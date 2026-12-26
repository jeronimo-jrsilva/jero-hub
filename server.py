#!/usr/bin/env python3
"""
Jero Hub — Local Static + REST Persistence & Cockpit Server (stdlib only)

Serves the Jero Hub PWA static assets, persists workouts/links/todos/notes
to ./data/, integrates live Track 034 internship tracking + scan triggering,
and monitors/starts local dev previews (SIRA v2 :8000, AtoGov :8095).

Endpoints:
  GET  /api/health
  GET  /api/workouts
  POST /api/workouts
  GET  /api/state
  POST /api/state/workouts | links | todos | notes
  GET  /api/estagios/status
  POST /api/estagios/scan
  GET  /api/dev/services
  POST /api/dev/start         ({"service": "sira_dev" | "atogov_dev"})
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
BACKUPS_DIR = DATA_DIR / "backups"

WORKOUTS_FILE = DATA_DIR / "workout_history.json"
LINKS_FILE = DATA_DIR / "links.json"
NOTES_STATE_FILE = DATA_DIR / "notes_state.json"
PROJECTS_FILE = DATA_DIR / "projects.json"
PROJECT_NOTES_FILE = DATA_DIR / "project_notes.json"

HOME_DIR = Path.home()
ESTAGIOS_DIR = HOME_DIR / "G-Sync" / "03_Carreira" / "Estagios_e_Vagas"
ESTAGIOS_DASHBOARD = ESTAGIOS_DIR / "DASHBOARD_CANDIDATURAS.md"
ESTAGIOS_HISTORICO = ESTAGIOS_DIR / "vagas_historico.json"
ESTAGIOS_SCANNER = ESTAGIOS_DIR / "rastreador_vagas.py"

SIRA_DIR = HOME_DIR / "G-Sync" / "06_Projetos" / "ads-senac-recaps" / "cockpit"
ATOGOV_DIR = HOME_DIR / "G-Sync" / "00_HQ" / "conductor" / "tracks" / "037-gerador-tr-edital-gov" / "atogov"
GCAL_CLI = HOME_DIR / "G-Sync" / "00_HQ" / "scripts" / "gcal_cli.py"

# Plugins locais opcionais (pasta ./local/ fica no .gitignore e nunca vai ao GitHub)
LOCAL_PLUGIN_API = None
if (BASE_DIR / "local" / "agents_api.py").exists():
    try:
        if str(BASE_DIR) not in sys.path:
            sys.path.insert(0, str(BASE_DIR))
        from local import agents_api as LOCAL_PLUGIN_API
    except Exception:
        LOCAL_PLUGIN_API = None
PENDENCIAS_FILE = HOME_DIR / "G-Sync" / "00_HQ" / "PENDENCIAS_E_IDEIAS.md"

CALENDAR_LOCK = threading.Lock()
CALENDAR_CACHE = {
    "days": 7,
    "fetchedAt": 0.0,
    "payload": None,
}
CALENDAR_TTL_SECONDS = 300

MAX_BODY_BYTES = 2 * 1024 * 1024  # 2 MiB
MAX_DAILY_BACKUPS = 30
ALLOWED_ORIGINS = {
    "http://127.0.0.1:8080",
    "http://localhost:8080",
}

WRITE_LOCK = threading.Lock()
SCAN_LOCK = threading.Lock()
SCAN_STATE = {
    "running": False,
    "startedAt": None,
    "finishedAt": None,
    "lastExitCode": None,
    "logLines": [],
}

DEV_SERVICES = {
    "sira_dev": {
        "name": "SIRA v2 (Repaginação Dev)",
        "host": "127.0.0.1",
        "port": 8000,
        "url": "http://127.0.0.1:8000/",
        "cwd": SIRA_DIR,
        "cmd": [str(SIRA_DIR / ".venv" / "bin" / "python"), str(SIRA_DIR / "manage.py"), "runserver", "127.0.0.1:8000"],
    },
    "atogov_dev": {
        "name": "AtoGov MVP (Track 037)",
        "host": "127.0.0.1",
        "port": 8095,
        "url": "http://127.0.0.1:8095/",
        "cwd": ATOGOV_DIR,
        "cmd": [str(ATOGOV_DIR / ".venv" / "bin" / "python"), str(ATOGOV_DIR / "manage.py"), "runserver", "127.0.0.1:8095"],
    },
    "syncthing": {
        "name": "Syncthing Web UI",
        "host": "127.0.0.1",
        "port": 8384,
        "url": "http://127.0.0.1:8384/",
        "cwd": None,
        "cmd": None,
    },
}


def ensure_data_dirs() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BACKUPS_DIR.mkdir(parents=True, exist_ok=True)


def atomic_write_json(path: Path, payload: object) -> None:
    ensure_data_dirs()
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def read_json(path: Path, default: object) -> object:
    if not path.exists():
        return default
    try:
        with path.open("r", encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return default


PENDENCIAS_SECTIONS = [
    ("prazos", "🚨 Prazos Reais", "## 🚨"),
    ("imediatas", "🔥 Pendências Imediatas", "## 🔥"),
    ("aguardando", "⏳ Aguardando Terceiros", "## ⏳"),
    ("ideias", "💡 Ideias no Freezer", "## 💡"),
]


def parse_pendencias_md() -> dict:
    """Lê ~/G-Sync/00_HQ/PENDENCIAS_E_IDEIAS.md em seções estruturadas + Guias HTML ativos (SSOT com o AGY)."""
    grupos = {k: [] for k, _, _ in PENDENCIAS_SECTIONS}
    guides = []
    hq_root = HOME_DIR / "G-Sync" / "00_HQ"
    if not PENDENCIAS_FILE.exists():
        return {"ok": False, "error": "Arquivo PENDENCIAS_E_IDEIAS.md não encontrado.", "groups": grupos, "guides": guides}

    lines = PENDENCIAS_FILE.read_text(encoding="utf-8").splitlines()
    current_key = None
    in_guides = False
    last_item = None

    # Passo 1: coleta Guias HTML ativos primeiro para mapear rótulos amigáveis
    for raw in lines:
        stripped = raw.strip()
        if stripped.startswith("## "):
            in_guides = ("guias" in stripped.lower() or "html" in stripped.lower())
            continue
        if not in_guides:
            continue
        m_g = re.match(r"^- \[([^\]]+)\]\(([^)]+)\)\s*(?:[—\-:]\s*(.*))?$", stripped)
        if m_g:
            g_title = m_g.group(1).strip()
            g_href = m_g.group(2).strip()
            g_desc = re.sub(r"[`*]", "", (m_g.group(3) or "").strip())
            rel_hq = ""
            if g_href.startswith("file:///home/jeronimo/G-Sync/00_HQ/"):
                rel_hq = g_href[len("file:///home/jeronimo/G-Sync/00_HQ/"):]
            elif not g_href.startswith(("http://", "https://", "file://")):
                rel_hq = g_href.lstrip("./")
            if rel_hq and not (hq_root / rel_hq).exists():
                continue
            url = f"/hq/{rel_hq}" if rel_hq else g_href
            guides.append({"title": g_title, "rel_hq": rel_hq, "url": url, "desc": g_desc})

    def extract_html_links(text_chunk: str, existing: list) -> list:
        seen = {x["url"] for x in existing}
        out = list(existing)
        for m_lnk in re.finditer(r"`?([a-zA-Z0-9_./-]+\.html)`?", text_chunk):
            cand = m_lnk.group(1).lstrip("./")
            rel = ""
            if (hq_root / cand).exists():
                rel = cand
            else:
                found = list(hq_root.rglob(Path(cand).name))
                if found:
                    rel = str(found[0].relative_to(hq_root))
            if rel:
                url = f"/hq/{rel}"
                if url not in seen:
                    seen.add(url)
                    g_lbl = next((g["title"] for g in guides if g["rel_hq"] == rel), None)
                    out.append({"label": g_lbl or Path(rel).stem.replace("_", " ").title(), "url": url})
        return out

    # Passo 2: coleta tarefas por seção + sub-bullets
    for idx, raw in enumerate(lines):
        stripped = raw.strip()
        if stripped.startswith("## "):
            current_key = None
            last_item = None
            for key, _, prefix in PENDENCIAS_SECTIONS:
                if stripped.startswith(prefix):
                    current_key = key
                    break
            continue
        if not current_key:
            continue
        # Sub-bullet recuado: anexa links HTML e resumo ao item pai
        if re.match(r"^\s{2,}-\s+", raw) and last_item is not None:
            sub_txt = re.sub(r"^\s*-\s+", "", raw).strip()
            last_item["links"] = extract_html_links(sub_txt, last_item["links"])
            continue
        m = re.match(r"^- \[([ xX])\]\s+(.+)$", stripped)
        if not m:
            continue
        done = m.group(1).lower() == "x"
        body = m.group(2).strip()
        m_bold = re.match(r"^\*\*(.+?)\*\*[:\s—-]*(.*)$", body)
        if m_bold:
            title = m_bold.group(1).rstrip(":").strip()
            detail = m_bold.group(2).strip()
        else:
            title = body
            detail = ""
        detail_clean = re.sub(r"\*\*(.+?)\*\*", r"\1", detail)
        detail_clean = re.sub(r"`(.+?)`", r"\1", detail_clean)
        item = {
            "line": idx,
            "section": current_key,
            "done": done,
            "title": title,
            "detail": detail_clean,
            "links": extract_html_links(body, []),
        }
        grupos[current_key].append(item)
        last_item = item

    totals = {k: sum(1 for it in v if not it["done"]) for k, v in grupos.items()}
    done_total = sum(sum(1 for it in v if it["done"]) for v in grupos.values())
    return {
        "ok": True,
        "source": str(PENDENCIAS_FILE),
        "groups": grupos,
        "guides": guides,
        "pendingCounts": totals,
        "totalOpen": sum(totals.values()),
        "totalDone": done_total,
    }


def toggle_pendencia_line(line_idx: int) -> tuple[bool, str]:
    if not PENDENCIAS_FILE.exists():
        return False, "Arquivo não encontrado."
    with WRITE_LOCK:
        lines = PENDENCIAS_FILE.read_text(encoding="utf-8").splitlines()
        if line_idx < 0 or line_idx >= len(lines):
            return False, "Linha fora do intervalo."
        line = lines[line_idx]
        if line.lstrip().startswith("- [ ] "):
            lines[line_idx] = line.replace("- [ ] ", "- [x] ", 1)
        elif line.lstrip().startswith("- [x] ") or line.lstrip().startswith("- [X] "):
            lines[line_idx] = re.sub(r"- \[[xX]\] ", "- [ ] ", line, count=1)
        else:
            return False, "Linha não é um item de checklist."
        PENDENCIAS_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return True, "ok"


def move_pendencia_line(line_idx: int, target_section: str) -> tuple[bool, str]:
    prefix_map = {k: p for k, _, p in PENDENCIAS_SECTIONS}
    if target_section not in prefix_map:
        return False, "Seção de destino inválida."
    if not PENDENCIAS_FILE.exists():
        return False, "Arquivo não encontrado."

    with WRITE_LOCK:
        lines = PENDENCIAS_FILE.read_text(encoding="utf-8").splitlines()
        if line_idx < 0 or line_idx >= len(lines):
            return False, "Linha fora do intervalo."
        raw_line = lines[line_idx]
        if not re.match(r"^\s*- \[[ xX]\]\s+", raw_line):
            return False, "Linha não é um item de checklist."

        # Remove linha original
        lines.pop(line_idx)

        # Encontra seção de destino e insere ao final dos itens dela
        prefix = prefix_map[target_section]
        sec_idx = None
        for i, ln in enumerate(lines):
            if ln.strip().startswith(prefix):
                sec_idx = i
                break
        if sec_idx is None:
            lines.append("")
            lines.append(raw_line)
        else:
            insert_at = sec_idx + 1
            while insert_at < len(lines) and not lines[insert_at].strip().startswith("## ") and lines[insert_at].strip() != "---":
                insert_at += 1
            while insert_at > sec_idx + 1 and lines[insert_at - 1].strip() == "":
                insert_at -= 1
            lines.insert(insert_at, raw_line)

        PENDENCIAS_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return True, "ok"


def archive_pendencias(line_idx: int | None = None) -> tuple[bool, str, int]:
    """Move itens concluídos [x] para a seção '## ✅ Concluídas (Arquivo)' sem apagar histórico."""
    if not PENDENCIAS_FILE.exists():
        return False, "Arquivo não encontrado.", 0

    archive_header = "## ✅ Concluídas (Arquivo)"
    hoje_str = datetime.now().strftime("%d/%m/%Y")

    with WRITE_LOCK:
        lines = PENDENCIAS_FILE.read_text(encoding="utf-8").splitlines()
        active_indices: set[int] = set()
        current_key = None
        for i, raw in enumerate(lines):
            st = raw.strip()
            if st.startswith("## "):
                current_key = None
                for key, _, prefix in PENDENCIAS_SECTIONS:
                    if st.startswith(prefix):
                        current_key = key
                        break
                continue
            if current_key and re.match(r"^- \[[xX]\]\s+", st):
                active_indices.add(i)

        if line_idx is not None:
            if line_idx not in active_indices:
                return False, "Só é possível arquivar um item que já esteja marcado como concluído [x].", 0
            to_archive = [line_idx]
        else:
            to_archive = sorted(active_indices)

        if not to_archive:
            return True, "Nenhum item concluído para arquivar.", 0

        archived_lines: list[str] = []
        for idx in reversed(to_archive):
            raw_ln = lines.pop(idx).strip()
            if "Concluído em " not in raw_ln:
                raw_ln = f"{raw_ln} *(Concluído em {hoje_str})*"
            archived_lines.append(raw_ln)
        archived_lines.reverse()

        arch_idx = None
        for i, ln in enumerate(lines):
            if ln.strip().startswith("## ✅"):
                arch_idx = i
                break

        if arch_idx is None:
            while lines and lines[-1].strip() == "":
                lines.pop()
            lines.extend(["", "---", "", archive_header, *archived_lines])
        else:
            insert_at = arch_idx + 1
            for ln in archived_lines:
                lines.insert(insert_at, ln)
                insert_at += 1

        PENDENCIAS_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return True, "ok", len(archived_lines)


def add_pendencia_item(section_key: str, text: str) -> tuple[bool, str]:
    clean = " ".join(str(text or "").strip().splitlines()).strip()
    if not clean:
        return False, "Texto vazio."
    prefix_map = {k: p for k, _, p in PENDENCIAS_SECTIONS}
    prefix = prefix_map.get(section_key, "## 💡")
    if not PENDENCIAS_FILE.exists():
        return False, "Arquivo não encontrado."
    with WRITE_LOCK:
        lines = PENDENCIAS_FILE.read_text(encoding="utf-8").splitlines()
        sec_idx = None
        for i, ln in enumerate(lines):
            if ln.strip().startswith(prefix):
                sec_idx = i
                break
        if sec_idx is None:
            lines.append("")
            lines.append(f"- [ ] {clean}")
        else:
            insert_at = sec_idx + 1
            while insert_at < len(lines) and not lines[insert_at].strip().startswith("## ") and lines[insert_at].strip() != "---":
                insert_at += 1
            # Insere logo após o último item da seção (antes de linhas em branco)
            while insert_at > sec_idx + 1 and lines[insert_at - 1].strip() == "":
                insert_at -= 1
            lines.insert(insert_at, f"- [ ] {clean}")
        PENDENCIAS_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return True, "ok"


def fetch_calendar_upcoming(days: int = 7, force: bool = False) -> dict:
    """Consulta próximos compromissos via gcal_cli.py oficial com cache em memória (5 min)."""
    days = max(1, min(30, int(days or 7)))
    now_ts = datetime.now().timestamp()

    with CALENDAR_LOCK:
        if (
            not force
            and CALENDAR_CACHE["payload"] is not None
            and CALENDAR_CACHE["days"] == days
            and (now_ts - CALENDAR_CACHE["fetchedAt"]) < CALENDAR_TTL_SECONDS
        ):
            return CALENDAR_CACHE["payload"]

    if not GCAL_CLI.exists():
        return {"ok": False, "error": f"gcal_cli.py não encontrado em {GCAL_CLI}", "days": days, "events": []}

    try:
        proc = subprocess.run(
            ["/usr/bin/python3", str(GCAL_CLI), "list", "--days", str(days), "--json"],
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "Erro ao consultar Google Calendar").strip()
            return {"ok": False, "error": err[:300], "days": days, "events": []}

        raw = json.loads(proc.stdout or "{}")
        events_raw = raw.get("events", []) if isinstance(raw, dict) else []
        today = datetime.now().date()
        tomorrow_iso = (today.toordinal() + 1)

        eventos = []
        for ev in events_raw:
            start = ev.get("start") or {}
            end = ev.get("end") or {}
            if "dateTime" in start:
                s_dt = str(start["dateTime"])
                e_dt = str(end.get("dateTime", ""))
                date_iso = s_dt[:10]
                t_start = s_dt[11:16]
                t_end = e_dt[11:16] if len(e_dt) >= 16 else ""
                time_label = f"{t_start}–{t_end}" if t_end else t_start
            else:
                date_iso = str(start.get("date", ""))[:10]
                time_label = "Dia todo"

            rel_label = ""
            try:
                d_obj = datetime.strptime(date_iso, "%Y-%m-%d").date()
                if d_obj == today:
                    rel_label = "Hoje"
                elif d_obj.toordinal() == tomorrow_iso:
                    rel_label = "Amanhã"
                else:
                    wds = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
                    rel_label = f"{wds[d_obj.weekday()]} {d_obj.strftime('%d/%m')}"
            except Exception:
                rel_label = date_iso

            eventos.append({
                "id": ev.get("id", ""),
                "date": date_iso,
                "dayLabel": rel_label,
                "isToday": rel_label == "Hoje",
                "time": time_label,
                "summary": ev.get("summary") or "(Sem título)",
                "calendar": ev.get("_calendar_label") or "Principal",
                "location": ev.get("location") or "",
                "htmlLink": ev.get("htmlLink") or "",
            })

        payload = {
            "ok": True,
            "days": days,
            "updatedAt": datetime.now().strftime("%H:%M"),
            "total": len(eventos),
            "events": eventos,
            "warnings": raw.get("errors", []) if isinstance(raw, dict) else [],
        }
        with CALENDAR_LOCK:
            CALENDAR_CACHE["days"] = days
            CALENDAR_CACHE["fetchedAt"] = now_ts
            CALENDAR_CACHE["payload"] = payload
        return payload
    except Exception as exc:
        return {"ok": False, "error": str(exc), "days": days, "events": []}


def is_port_open(host: str, port: int) -> bool:
    try:
        with socket.create_connection((host, port), timeout=0.18):
            return True
    except OSError:
        return False


def get_dev_services_status() -> dict:
    result = {}
    for key, cfg in DEV_SERVICES.items():
        online = is_port_open(cfg["host"], cfg["port"])
        can_start = bool(cfg["cmd"] and Path(cfg["cmd"][0]).exists())
        result[key] = {
            "id": key,
            "name": cfg["name"],
            "url": cfg["url"],
            "port": cfg["port"],
            "online": online,
            "canStart": can_start,
        }
    return result


def start_dev_service(service_id: str) -> tuple[bool, str, dict]:
    cfg = DEV_SERVICES.get(service_id)
    if not cfg or not cfg["cmd"]:
        return False, "Serviço inválido ou não iniciável pelo Hub.", {}
    if is_port_open(cfg["host"], cfg["port"]):
        return True, "Serviço já está online.", {"url": cfg["url"], "online": True}
    python_bin = Path(cfg["cmd"][0])
    if not python_bin.exists():
        return False, f"Interpretador não encontrado: {python_bin}", {}

    try:
        subprocess.Popen(
            cfg["cmd"],
            cwd=str(cfg["cwd"]),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        return True, f"{cfg['name']} iniciando em {cfg['url']}...", {"url": cfg["url"], "starting": True}
    except Exception as exc:
        return False, f"Falha ao iniciar {cfg['name']}: {exc}", {}


def parse_estagios_status() -> dict:
    ultima_varredura = "Não registrada"
    retornos: list[str] = []
    vagas_fortaleza: list[dict] = []
    vagas_remotas: list[dict] = []
    prontas_envio: list[dict] = []
    enviadas_dashboard = 0

    if ESTAGIOS_DASHBOARD.exists():
        try:
            text = ESTAGIOS_DASHBOARD.read_text(encoding="utf-8", errors="ignore")
            m_data = re.search(r"Última varredura executada em:\s*\*\*(.+?)\*\*", text)
            if m_data:
                ultima_varredura = m_data.group(1).strip()

            sec_radar = re.search(r"## 🔔 Radar de Retornos.*?\n(.*?)\n---", text, flags=re.DOTALL)
            if sec_radar:
                for line in sec_radar.group(1).splitlines():
                    line = line.strip()
                    if line.startswith("- "):
                        clean = re.sub(r"\*\*", "", line[2:]).strip()
                        retornos.append(clean)

            # Parse markdown tables
            for line in text.splitlines():
                if not line.startswith("|"):
                    continue
                parts = [p.strip() for p in line.strip("|").split("|")]
                if len(parts) < 6:
                    continue
                row_id = parts[0]
                empresa = re.sub(r"\*\*", "", parts[1]).strip()
                cargo = parts[2].strip()
                canal = parts[3].strip()
                link_col = parts[4].strip()
                status_col = parts[5].strip()

                m_link = re.search(r"\((https?://[^)]+|mailto:[^)]+)\)", link_col)
                url = m_link.group(1) if m_link else ""

                if re.match(r"^L\d+$", row_id):
                    vagas_fortaleza.append({
                        "id": row_id, "empresa": empresa, "cargo": cargo,
                        "canal": canal, "url": url, "status": status_col,
                    })
                elif re.match(r"^R\d+$", row_id):
                    vagas_remotas.append({
                        "id": row_id, "empresa": empresa, "cargo": cargo,
                        "canal": canal, "url": url, "status": status_col,
                    })
                elif re.match(r"^D\d+$", row_id):
                    if "Pronta" in status_col:
                        prontas_envio.append({
                            "id": row_id, "empresa": empresa, "cargo": cargo,
                            "local": canal, "url": url, "status": status_col,
                        })
                    elif "Enviada" in status_col:
                        enviadas_dashboard += 1
        except Exception:
            pass

    historico = read_json(ESTAGIOS_HISTORICO, [])
    if not isinstance(historico, list):
        historico = []

    now = datetime.now()
    ultimos_disparos = []
    # Deduplicate by recipient keeping the newest sent_at
    por_dest = {}
    for item in historico:
        if not isinstance(item, dict):
            continue
        sent_raw = item.get("sent_at") or ""
        key = item.get("recipient") or item.get("company") or sent_raw
        prev = por_dest.get(key)
        if not prev or sent_raw > (prev.get("sent_at") or ""):
            por_dest[key] = item

    ordenados = sorted(por_dest.values(), key=lambda x: x.get("sent_at") or "", reverse=True)
    em_trava_14d = 0
    for item in ordenados:
        sent_raw = item.get("sent_at") or ""
        dias_passados = None
        dias_restantes = 0
        data_fmt = sent_raw[:10]
        try:
            dt = datetime.fromisoformat(sent_raw.replace("Z", "+00:00"))
            if dt.tzinfo is not None:
                dt = dt.replace(tzinfo=None)
            dias_passados = max(0, (now - dt).days)
            comp_low = (item.get("company") or "").lower()
            limite_cd = 60 if "fortes" in comp_low else 45
            dias_restantes = max(0, limite_cd - dias_passados)
            data_fmt = dt.strftime("%d/%m/%Y")
            if dias_restantes > 0:
                em_trava_14d += 1
        except Exception:
            pass

        if len(ultimos_disparos) < 12:
            ultimos_disparos.append({
                "company": item.get("company") or "Empresa",
                "title": item.get("title") or "",
                "recipient": item.get("recipient") or "",
                "sentAt": data_fmt,
                "diasRestantes": dias_restantes,
            })

    with SCAN_LOCK:
        scan_snapshot = {
            "running": SCAN_STATE["running"],
            "startedAt": SCAN_STATE["startedAt"],
            "finishedAt": SCAN_STATE["finishedAt"],
            "lastExitCode": SCAN_STATE["lastExitCode"],
            "logLines": list(SCAN_STATE["logLines"][-18:]),
        }

    return {
        "ultimaVarredura": ultima_varredura,
        "retornosRadar": retornos,
        "kpis": {
            "fortalezaMapeadas": len(vagas_fortaleza),
            "remotasMapeadas": len(vagas_remotas),
            "prontasEnvio": len(prontas_envio),
            "enviadasDashboard": enviadas_dashboard,
            "totalHistorico": len(historico),
            "emTrava14d": em_trava_14d,
        },
        "vagasFortaleza": vagas_fortaleza[:8],
        "vagasRemotas": vagas_remotas[:8],
        "prontasEnvio": prontas_envio[:12],
        "ultimosDisparos": ultimos_disparos,
        "portais": [
            {"name": "CIDE Estágios", "url": "https://www.cideestagio.com.br/", "tag": "Fortaleza"},
            {"name": "CIEE", "url": "https://portal.ciee.org.br/", "tag": "Nacional"},
            {"name": "IEL Ceará", "url": "https://iel-ce.org.br/", "tag": "Ceará"},
            {"name": "WallJobs", "url": "https://www.walljobs.com.br/", "tag": "Tech"},
            {"name": "Super Estágios", "url": "https://www.superestagios.com.br/", "tag": "Nacional"},
        ],
        "scan": scan_snapshot,
    }


def trigger_estagios_scan() -> tuple[bool, str]:
    if not ESTAGIOS_SCANNER.exists():
        return False, f"Script não encontrado: {ESTAGIOS_SCANNER}"
    with SCAN_LOCK:
        if SCAN_STATE["running"]:
            return True, "Varredura já está em andamento."
        SCAN_STATE["running"] = True
        SCAN_STATE["startedAt"] = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
        SCAN_STATE["finishedAt"] = None
        SCAN_STATE["lastExitCode"] = None
        SCAN_STATE["logLines"] = [f"[{SCAN_STATE['startedAt']}] Iniciando rastreador_vagas.py..."]

    def _worker():
        try:
            proc = subprocess.Popen(
                ["/usr/bin/python3", str(ESTAGIOS_SCANNER)],
                cwd=str(ESTAGIOS_DIR),
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
            )
            if proc.stdout:
                for raw_line in proc.stdout:
                    line = raw_line.rstrip()
                    if not line:
                        continue
                    with SCAN_LOCK:
                        SCAN_STATE["logLines"].append(line)
                        if len(SCAN_STATE["logLines"]) > 60:
                            SCAN_STATE["logLines"] = SCAN_STATE["logLines"][-60:]
            rc = proc.wait()
            with SCAN_LOCK:
                SCAN_STATE["running"] = False
                SCAN_STATE["lastExitCode"] = rc
                SCAN_STATE["finishedAt"] = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
                SCAN_STATE["logLines"].append(f"[{SCAN_STATE['finishedAt']}] Finalizado (exit={rc}).")
        except Exception as exc:
            with SCAN_LOCK:
                SCAN_STATE["running"] = False
                SCAN_STATE["lastExitCode"] = -1
                SCAN_STATE["finishedAt"] = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
                SCAN_STATE["logLines"].append(f"Erro ao executar scanner: {exc}")

    threading.Thread(target=_worker, daemon=True).start()
    return True, "Varredura iniciada em background."


def count_completed_sets(store: dict) -> int:
    days = store.get("days")
    if not isinstance(days, dict):
        return 0
    total = 0
    for rec in days.values():
        if not isinstance(rec, dict) or rec.get("type") == "R":
            continue
        sets = rec.get("sets")
        if not isinstance(sets, dict):
            continue
        for ex_key in ("ex1", "ex2", "ex3"):
            arr = sets.get(ex_key)
            if isinstance(arr, list):
                total += sum(1 for v in arr if bool(v))
    return total


def rotate_workout_backup() -> None:
    if not WORKOUTS_FILE.exists():
        return
    today = datetime.now().strftime("%Y-%m-%d")
    backup_target = BACKUPS_DIR / f"workout_history_{today}.json"
    if not backup_target.exists():
        shutil.copy2(WORKOUTS_FILE, backup_target)
    backups = sorted(BACKUPS_DIR.glob("workout_history_????-??-??.json"))
    for stale in backups[:-MAX_DAILY_BACKUPS]:
        try:
            stale.unlink()
        except OSError:
            pass


def load_workouts() -> dict:
    data = read_json(WORKOUTS_FILE, None)
    if isinstance(data, dict) and isinstance(data.get("days"), dict):
        return data
    return {
        "version": 1,
        "updatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "days": {},
    }


def save_workouts(payload: object, force: bool = False) -> tuple[bool, str, dict]:
    if not isinstance(payload, dict) or not isinstance(payload.get("days"), dict):
        return False, "Payload de treinos inválido (esperado objeto com chave 'days').", {}

    with WRITE_LOCK:
        existing = load_workouts()
        existing_days = existing.get("days", {})
        incoming_days = payload.get("days", {})

        if not force and len(existing_days) >= 2:
            if len(incoming_days) == 0:
                return False, "Bloqueado: tentativa de sobrescrever histórico real com payload vazio.", existing
            if (
                len(incoming_days) == 1
                and "2026-11-27" in incoming_days
                and count_completed_sets(payload) <= 3
                and count_completed_sets(existing) > 3
            ):
                return False, "Bloqueado: payload aparenta ser seed inicial e não sobrescreverá histórico real.", existing

        rotate_workout_backup()
        payload = dict(payload)
        payload.setdefault("version", 1)
        payload["updatedAt"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        atomic_write_json(WORKOUTS_FILE, payload)
        return True, "ok", payload


def load_project_notes() -> dict:
    data = read_json(PROJECT_NOTES_FILE, None)
    if isinstance(data, dict):
        return {k: str(v) for k, v in data.items() if isinstance(k, str)}
    return {}


def save_project_note(project_id: str, note: str) -> dict:
    with WRITE_LOCK:
        notes = load_project_notes()
        notes[project_id] = note
        atomic_write_json(PROJECT_NOTES_FILE, notes)
        return notes


def load_notes_state() -> dict:
    data = read_json(NOTES_STATE_FILE, None)
    if isinstance(data, dict):
        return {
            "notes": data.get("notes", "") if isinstance(data.get("notes"), str) else "",
            "todos": data.get("todos", []) if isinstance(data.get("todos"), list) else [],
            "updatedAt": data.get("updatedAt"),
        }
    return {"notes": "", "todos": [], "updatedAt": None}


def save_notes_state(*, notes: str | None = None, todos: list | None = None) -> dict:
    with WRITE_LOCK:
        state = load_notes_state()
        if notes is not None:
            state["notes"] = notes
        if todos is not None:
            state["todos"] = todos
        state["updatedAt"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        atomic_write_json(NOTES_STATE_FILE, state)
        return state


class JeroHubHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def end_headers(self) -> None:
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def _send_json(self, status: int, data: object) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self, allow_empty: bool = False) -> tuple[bool, object]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return False, "Content-Length inválido."
        if length == 0 and allow_empty:
            return True, {}
        if length <= 0 or length > MAX_BODY_BYTES:
            return False, f"Corpo da requisição fora do limite (1..{MAX_BODY_BYTES} bytes)."
        raw = self.rfile.read(length)
        try:
            return True, json.loads(raw.decode("utf-8"))
        except Exception as exc:
            return False, f"JSON inválido: {exc}"

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            workouts = load_workouts()
            self._send_json(
                HTTPStatus.OK,
                {
                    "status": "ok",
                    "storage": "disk",
                    "workoutDays": len(workouts.get("days", {})),
                    "workoutSets": count_completed_sets(workouts),
                    "updatedAt": workouts.get("updatedAt"),
                },
            )
            return

        if path in ("/api/workouts", "/api/state/workouts"):
            self._send_json(HTTPStatus.OK, load_workouts())
            return

        if path == "/api/state":
            notes_state = load_notes_state()
            self._send_json(
                HTTPStatus.OK,
                {
                    "storage": "disk",
                    "workouts": load_workouts(),
                    "links": read_json(LINKS_FILE, None),
                    "projects": read_json(PROJECTS_FILE, {"projects": []}),
                    "projectNotes": load_project_notes(),
                    "todos": notes_state["todos"],
                    "notes": notes_state["notes"],
                },
            )
            return

        if path == "/api/state/project-notes":
            self._send_json(HTTPStatus.OK, load_project_notes())
            return

        if path == "/api/state/links":
            self._send_json(HTTPStatus.OK, read_json(LINKS_FILE, {}))
            return

        if path == "/api/state/todos":
            self._send_json(HTTPStatus.OK, load_notes_state()["todos"])
            return

        if path == "/api/state/notes":
            self._send_json(HTTPStatus.OK, {"notes": load_notes_state()["notes"]})
            return

        if path == "/api/estagios/status":
            self._send_json(HTTPStatus.OK, parse_estagios_status())
            return

        if path == "/api/dev/services":
            self._send_json(HTTPStatus.OK, get_dev_services_status())
            return

        if path == "/api/calendar/upcoming":
            qs = parse_qs(parsed.query)
            try:
                days = int(qs.get("days", ["7"])[0])
            except ValueError:
                days = 7
            force = qs.get("force", ["0"])[0] in ("1", "true", "yes")
            self._send_json(HTTPStatus.OK, fetch_calendar_upcoming(days=days, force=force))
            return

        if path == "/api/pendencias":
            self._send_json(HTTPStatus.OK, parse_pendencias_md())
            return

        # Rota estática local para a Checklist Mestre e Guias HTML ativos do HQ (funciona sem AGY!)
        if path in ("/checklist", "/checklist/"):
            target = (HOME_DIR / "G-Sync" / "00_HQ" / "checklist_pendencias.html").resolve()
            if target.exists():
                data = target.read_bytes()
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return

        if path.startswith("/hq/"):
            hq_root = (HOME_DIR / "G-Sync" / "00_HQ").resolve()
            rel = path[len("/hq/"):].lstrip("/")
            try:
                target = (hq_root / rel).resolve()
                allowed_exts = {".html", ".htm", ".png", ".jpg", ".jpeg", ".svg", ".webp", ".css", ".js"}
                if target.is_relative_to(hq_root) and target.is_file() and target.suffix.lower() in allowed_exts:
                    import mimetypes
                    ctype, _ = mimetypes.guess_type(str(target))
                    ctype = ctype or "application/octet-stream"
                    if target.suffix.lower() in {".html", ".htm"}:
                        ctype = "text/html; charset=utf-8"
                    data = target.read_bytes()
                    self.send_response(HTTPStatus.OK)
                    self.send_header("Content-Type", ctype)
                    self.send_header("Cache-Control", "no-store")
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                    return
            except Exception:
                pass
            self.send_error(HTTPStatus.NOT_FOUND, "Arquivo HQ não encontrado.")
            return

        if LOCAL_PLUGIN_API and LOCAL_PLUGIN_API.handle_get(self, path, parsed):
            return

        if path.startswith("/api/"):
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint não encontrado."})
            return

        super().do_GET()

    def do_POST(self) -> None:
        self._handle_write()

    def do_PUT(self) -> None:
        self._handle_write()

    def _handle_write(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)
        force = qs.get("force", ["0"])[0] in ("1", "true", "yes")

        if path == "/api/estagios/scan":
            ok, msg = trigger_estagios_scan()
            self._send_json(
                HTTPStatus.ACCEPTED if ok else HTTPStatus.BAD_REQUEST,
                {"ok": ok, "message": msg, "status": parse_estagios_status()},
            )
            return

        if path == "/api/dev/start":
            ok, body = self._read_json_body(allow_empty=False)
            if not ok or not isinstance(body, dict):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Envie {\"service\": \"sira_dev\" | \"atogov_dev\"}."})
                return
            started, msg, info = start_dev_service(str(body.get("service", "")))
            self._send_json(
                HTTPStatus.OK if started else HTTPStatus.BAD_REQUEST,
                {"ok": started, "message": msg, **info},
            )
            return

        ok, body = self._read_json_body()
        if not ok:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": body})
            return

        if path in ("/api/workouts", "/api/state/workouts"):
            saved, msg, data = save_workouts(body, force=force)
            if not saved:
                self._send_json(HTTPStatus.CONFLICT, {"error": msg, "current": data})
                return
            self._send_json(HTTPStatus.OK, {"ok": True, "workouts": data})
            return

        if path == "/api/state/links":
            if not isinstance(body, dict) or not isinstance(body.get("categories"), list):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Payload de links inválido."})
                return
            with WRITE_LOCK:
                atomic_write_json(LINKS_FILE, body)
            self._send_json(HTTPStatus.OK, {"ok": True})
            return

        if path == "/api/state/todos":
            if not isinstance(body, list):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Payload de tarefas inválido (esperado lista)."})
                return
            state = save_notes_state(todos=body)
            self._send_json(HTTPStatus.OK, {"ok": True, "updatedAt": state["updatedAt"]})
            return

        if path == "/api/state/notes":
            if isinstance(body, dict) and isinstance(body.get("notes"), str):
                notes_text = body["notes"]
            else:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Payload de notas inválido (esperado {\"notes\": \"...\"})."})
                return
            state = save_notes_state(notes=notes_text)
            self._send_json(HTTPStatus.OK, {"ok": True, "updatedAt": state["updatedAt"]})
            return

        if path == "/api/state/project-notes":
            if not isinstance(body, dict) or not isinstance(body.get("projectId"), str) or not isinstance(body.get("note"), str):
                self._send_json(
                    HTTPStatus.BAD_REQUEST,
                    {"error": "Payload inválido (esperado {\"projectId\": \"...\", \"note\": \"...\"})."},
                )
                return
            save_project_note(body["projectId"].strip(), body["note"])
            self._send_json(HTTPStatus.OK, {"ok": True})
            return

        if path == "/api/pendencias/toggle":
            if not isinstance(body, dict) or not isinstance(body.get("line"), int):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Envie {\"line\": <int>}."})
                return
            ok_t, msg_t = toggle_pendencia_line(body["line"])
            if not ok_t:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": msg_t})
                return
            self._send_json(HTTPStatus.OK, {"ok": True, "pendencias": parse_pendencias_md()})
            return

        if path == "/api/pendencias/add":
            if not isinstance(body, dict) or not isinstance(body.get("text"), str):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Envie {\"section\": \"ideias\", \"text\": \"...\"}."})
                return
            ok_a, msg_a = add_pendencia_item(str(body.get("section") or "ideias"), body["text"])
            if not ok_a:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": msg_a})
                return
            self._send_json(HTTPStatus.OK, {"ok": True, "pendencias": parse_pendencias_md()})
            return

        if path == "/api/pendencias/move":
            if not isinstance(body, dict) or not isinstance(body.get("line"), int) or not isinstance(body.get("target"), str):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Envie {\"line\": <int>, \"target\": \"imediatas\" | \"aguardando\" | \"ideias\"}."})
                return
            ok_m, msg_m = move_pendencia_line(body["line"], body["target"].strip())
            if not ok_m:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": msg_m})
                return
            self._send_json(HTTPStatus.OK, {"ok": True, "pendencias": parse_pendencias_md()})
            return

        if path == "/api/pendencias/archive":
            line_val = body.get("line") if isinstance(body, dict) else None
            if line_val is not None and not isinstance(line_val, int):
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Campo 'line' deve ser inteiro ou omitido."})
                return
            ok_ar, msg_ar, count_ar = archive_pendencias(line_val)
            if not ok_ar:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": msg_ar})
                return
            self._send_json(HTTPStatus.OK, {"ok": True, "archived": count_ar, "pendencias": parse_pendencias_md()})
            return

        if LOCAL_PLUGIN_API and LOCAL_PLUGIN_API.handle_post(self, path, body):
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint não encontrado."})


def main() -> None:
    parser = argparse.ArgumentParser(description="Jero Hub local server with JSON disk persistence")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8080, help="Listen port (default: 8080)")
    args = parser.parse_args()

    ensure_data_dirs()
    server = ThreadingHTTPServer((args.host, args.port), JeroHubHandler)
    print(f"[jero-hub] Serving {BASE_DIR} at http://{args.host}:{args.port} (API /api/state, /api/estagios, /api/dev)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
