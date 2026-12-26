/* =========================================================================
   Jero Hub — Cockpit Pessoal PWA (Fase 1)
   Schema compatível com tracker.html e preparado para API Django (Fase 2)
   ========================================================================= */

const KEYS = {
  LINKS: "jero_hub_links_v1",
  TREINO: "jeronimo_micro_treino_v1",
  NOTES: "jero_hub_notes_v1",
  TODOS: "jero_hub_todos_v1",
  THEME: "jero_hub_theme_v1",
  PROJECT_NOTES: "jero_hub_project_notes_v1",
  SIDEBAR: "jero_hub_sidebar_collapsed_v1"
};

function applySidebarState(collapsed) {
  const isCollapsed = Boolean(collapsed);
  document.body.classList.toggle("sidebar-collapsed", isCollapsed);
  localStorage.setItem(KEYS.SIDEBAR, isCollapsed ? "1" : "0");
  const btn = document.getElementById("btnToggleSidebar");
  if (btn) {
    btn.title = isCollapsed ? "Mostrar barra lateral (Ctrl+B)" : "Ocultar barra lateral (Ctrl+B)";
    btn.setAttribute("aria-expanded", String(!isCollapsed));
  }
}

function toggleSidebar() {
  applySidebarState(!document.body.classList.contains("sidebar-collapsed"));
}

function applyTheme(theme) {
  const valid = theme === "creme" ? "creme" : "obsidian";
  document.documentElement.setAttribute("data-theme", valid);
  localStorage.setItem(KEYS.THEME, valid);
  const meta = document.getElementById("metaThemeColor");
  if (meta) meta.setAttribute("content", valid === "creme" ? "#f6f2e9" : "#0f1116");
  const lbl = document.getElementById("themeToggleLabel");
  if (lbl) lbl.textContent = valid === "creme" ? "🌙 Tema Obsidian" : "☀️ Tema Creme";
  const topBtn = document.getElementById("btnToggleThemeTop");
  if (topBtn) topBtn.textContent = valid === "creme" ? "🌙" : "☀️";
  const mobBtn = document.getElementById("btnToggleThemeMobile");
  if (mobBtn) mobBtn.textContent = valid === "creme" ? "🌙" : "☀️";
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") || "obsidian";
  applyTheme(cur === "obsidian" ? "creme" : "obsidian");
}

const DEFAULT_LINKS_FALLBACK = {
  version: 1,
  categories: [
    {
      id: "faculdade",
      title: "Faculdade · ADS Senac",
      icon: "🎓",
      accent: "#38bdf8",
      links: [
        { id: "ads-recaps", title: "Portal ADS-Recaps (SIRA)", subtitle: "Resumos auditados, busca Ctrl+K e glossário 2026.2", url: "https://jeronimo-jrsilva.github.io/ads-senac-recaps/", badge: "Produção", tags: "recaps sira aulas resumos provas" },
        { id: "classroom", title: "Google Classroom", subtitle: "Turmas de ADS (C/C++, POO Java, BD, PI)", url: "https://classroom.google.com/", badge: "Turmas", tags: "google classroom tarefas provas" },
        { id: "plataforma-a", title: "Plataforma A · Faculdade Senac", subtitle: "AVA, notas, provas e biblioteca digital", url: "https://faculdadesenacce.grupoa.education/plataforma/auth/signin", badge: "AVA", tags: "ava senac plataforma a notas" },
        { id: "semana-academica", title: "Semana Acadêmica 2026.2", subtitle: "Sistema de inscrições · Mostra & Desafio Jangada", url: "https://semana.estagio.top/", badge: "Evento", tags: "semana academica edital sira mostra" }
      ]
    },
    {
      id: "docencia",
      title: "Docência · Senac & Aulas",
      icon: "👨‍🏫",
      accent: "#f59e0b",
      links: [
        { id: "portal-ensino", title: "Portal de Ensino (Turma 407)", subtitle: "Cadernos oficiais de Excel e downloads dos alunos", url: "https://jeronimo-jrsilva.github.io/portal-ensino/", badge: "Excel 407", tags: "excel alunos cadernos downloads" },
        { id: "sig-senac", title: "SIG · Senac Ceará", subtitle: "Frequência, diário de classe e gestão docente", url: "https://cloud.plataforma.senac.br/#/login", badge: "Gestão", tags: "sig senac frequencia diario" },
        { id: "portal-monica", title: "Portal Mônica Araújo", subtitle: "Aulas particulares de inglês", url: "https://jeronimo-jrsilva.github.io/monica-araujo-english/", badge: "Inglês", tags: "monica ingles particular" },
        { id: "gdrive", title: "Google Drive", subtitle: "Planilhas, backups e materiais compartilhados", url: "https://drive.google.com/", badge: "Arquivos", tags: "drive nuvem planilhas" }
      ]
    },
    {
      id: "dev",
      title: "Dev, Portfólio & Carreira",
      icon: "💻",
      accent: "#a78bfa",
      links: [
        { id: "github-profile", title: "GitHub · jeronimo-jrsilva", subtitle: "Repositórios, commits e portfólio público", url: "https://github.com/jeronimo-jrsilva", badge: "Perfil", tags: "github git repositorios codigo" },
        { id: "repo-televault", title: "TeleVault Cockpit", subtitle: "Daemon Telegram + Whisper + Waybar + AI Watch", url: "https://github.com/jeronimo-jrsilva/televault-cockpit", badge: "Portfólio", tags: "televault telegram linux python" },
        { id: "repo-recaps", title: "Repo ADS-Recaps (SIRA)", subtitle: "Django ORM + SQLite 3FN + SSG GitHub Pages", url: "https://github.com/jeronimo-jrsilva/ads-senac-recaps", badge: "Django", tags: "django sqlite ssg python" },
        { id: "cide-estagios", title: "CIDE Estágios", subtitle: "Portal de vagas de estágio em Fortaleza", url: "https://www.cideestagio.com.br/", badge: "Estágio", tags: "estagio vagas cide fortaleza" }
      ]
    },
    {
      id: "rotina",
      title: "Rotina, Agenda & Saúde",
      icon: "📅",
      accent: "#34d399",
      links: [
        { id: "gcalendar", title: "Google Calendar", subtitle: "Aulas, provas, despesas e receitas recorrentes", url: "https://calendar.google.com/calendar/u/0/r/week", badge: "Agenda", tags: "calendario agenda provas contas" },
        { id: "gmail", title: "Gmail", subtitle: "E-mails da faculdade, Catalise e candidaturas", url: "https://mail.google.com/", badge: "E-mail", tags: "email gmail mensagens" },
        { id: "guia-treino-pdf", title: "Cartilha de Micro-Treino (PDF)", subtitle: "Guia ilustrado Dia A (Puxar) e Dia B (Empurrar)", url: "./assets/treino/Guia_Micro_Treino_Halteres_Fase1.pdf", badge: "PDF Offline", tags: "treino halteres cartilha pdf exercicios" },
        { id: "tab-treino", title: "Abrir Tracker de Micro-Treino", subtitle: "Marcar séries em 1 clique + mapa de 28 dias", url: "#treino", badge: "Interno", tags: "treino halteres series tracker" }
      ]
    },
    {
      id: "casa",
      title: "Em Casa · Ferramentas Locais",
      icon: "🏠",
      accent: "#fb923c",
      links: [
        { id: "django-local", title: "Django Admin Local", subtitle: "Cockpit de curadoria local (localhost:8000)", url: "http://127.0.0.1:8000/admin/", badge: "Local", tags: "django admin local dev" },
        { id: "syncthing-local", title: "Syncthing Web UI", subtitle: "Sincronia de áudios tablet/PC (localhost:8384)", url: "http://127.0.0.1:8384/", badge: "Local", tags: "syncthing sync audio local" }
      ]
    }
  ]
};

const WORKOUT_PLANS = {
  A: {
    label: "Dia A — Puxar & Postura",
    exercises: [
      {
        id: "ex1", num: 1, img: "./assets/treino/A_ex1.jpg",
        name: "Remada Unilateral (Apoiado na Cadeira)", muscle: "Costas / Postura",
        defaultReps: "10", range: "8–12/lado",
        cues: {
          pos: "Mão firme no assento da cadeira ou mesa, pés afastados e coluna reta.",
          mov: "Puxe o haltere em direção ao quadril/umbigo com cotovelo colado ao tronco; desça em 2s. Faça os dois lados.",
          resp: "Solte o ar ao puxar; inspire descendo devagar.",
          evite: "Girar o tronco para roubar impulso ou encolher o ombro."
        }
      },
      {
        id: "ex2", num: 2, img: "./assets/treino/A_ex2.jpg",
        name: "Rosca Martelo (Em Pé ou Sentado)", muscle: "Bíceps & Antebraço",
        defaultReps: "10", range: "8–12",
        cues: {
          pos: "Tronco firme, palmas voltadas uma para a outra (polegares para cima).",
          mov: "Suba até os ombros mantendo os cotovelos parados junto às costelas.",
          resp: "Solte o ar na subida; inspire controlando a descida (2s).",
          evite: "Balançar a lombar. (Pode alternar com Rosca Direta quando quiser variar.)"
        }
      },
      {
        id: "ex3", num: 3, img: "./assets/treino/A_ex3.jpg",
        name: "Encolhimento de Ombros (Trapézio)", muscle: "Trapézio / Cervical",
        defaultReps: "12", range: "10–15",
        cues: {
          pos: "Em pé, peito aberto e braços completamente estendidos ao lado do corpo.",
          mov: "Suba os ombros em direção às orelhas, segure 1s no topo e desça devagar.",
          resp: "Solte o ar ao subir; inspire descendo completamente.",
          evite: "Dobrar os cotovelos ou girar os ombros em círculos."
        }
      }
    ]
  },
  B: {
    label: "Dia B — Empurrar",
    exercises: [
      {
        id: "ex1", num: 4, img: "./assets/treino/B_ex1.jpg",
        name: "Desenvolvimento de Ombros (Sentado)", muscle: "Ombros (Deltoides)",
        defaultReps: "10", range: "8–12",
        cues: {
          pos: "Sentado com costas retas (ou em pé), halteres na altura das orelhas e cotovelos ~30° à frente.",
          mov: "Empurre verticalmente até quase estender os braços e volte controlando.",
          resp: "Solte o ar ao empurrar para cima; inspire descendo devagar.",
          evite: "Arquear a lombar ou abrir demais os cotovelos para trás."
        }
      },
      {
        id: "ex2", num: 5, img: "./assets/treino/B_ex2.jpg",
        name: "Tríceps Francês Bilateral (1 Haltere)", muscle: "Tríceps",
        defaultReps: "10", range: "10–12",
        cues: {
          pos: "Segure apenas 1 haltere na vertical com as duas mãos sob a anilha superior.",
          mov: "Desça atrás da cabeça dobrando só os cotovelos e estenda para o teto.",
          resp: "Solte o ar ao estender para cima; inspire descendo atrás da cabeça.",
          evite: "Abrir muito os cotovelos para os lados ou tentar unilateral com 8 kg no início."
        }
      },
      {
        id: "ex3", num: 6, img: "./assets/treino/B_ex3.jpg",
        name: "Flexão Inclinada na Mesa (ou Squeeze Press)", muscle: "Peitoral & Tríceps",
        defaultReps: "12", range: "10–15",
        cues: {
          pos: "Mãos firmes na borda da mesa, corpo reto em diagonal da cabeça aos calcanhares.",
          mov: "Desça o peito até a borda da mesa (cotovelos a ~45°) e empurre de volta.",
          resp: "Inspire descendo; solte o ar empurrando a mesa.",
          evite: "Deixar o quadril cair. (Alternativa em pé: Squeeze Press apertando 1 haltere entre as palmas.)"
        }
      }
    ]
  }
};

/* =========================================================================
   STATE & HELPERS
   ========================================================================= */
function fmtISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function defaultDayType(iso) {
  const dow = parseISO(iso).getDay();
  if (dow === 0) return "R";
  return (dow === 1 || dow === 3 || dow === 5) ? "A" : "B";
}
function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let linksData = null;
let activeCategory = "all";
let searchQuery = "";
let workoutStore = loadWorkoutStore();
let selectedISO = fmtISO(new Date());
let compactMode = false;
let todos = loadTodos();
let quickNotesText = localStorage.getItem(KEYS.NOTES) || "";
let diskSyncEnabled = false;
let devServicesStatus = {};
let estagiosData = null;
let estagiosPollTimer = null;
let calendarDays = 7;
let calendarData = null;
let pendenciasData = null;
let activePendSection = "imediatas";
let projectsList = [];
let projectNotesMap = loadProjectNotesLocal();
let activeProjectId = null;

function loadProjectNotesLocal() {
  try {
    const raw = localStorage.getItem(KEYS.PROJECT_NOTES);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {};
}

function isHttpOrigin() {
  return location.protocol === "http:" || location.protocol === "https:";
}

function updateStorageStatusBadge(text) {
  const el = document.getElementById("pwaStatus");
  if (el) el.textContent = text;
}

async function apiPost(endpoint, payload) {
  if (!isHttpOrigin()) return null;
  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    });
    if (resp.ok) {
      diskSyncEnabled = true;
      return await resp.json();
    }
    if (resp.status === 409) {
      const conflict = await resp.json().catch(() => null);
      console.warn("[jero-hub] Proteção anti-sobrescrita ativada:", conflict?.error);
      if (conflict?.current && endpoint.includes("workouts")) {
        workoutStore = conflict.current;
        localStorage.setItem(KEYS.TREINO, JSON.stringify(workoutStore));
        renderWorkout();
      }
    }
  } catch (_) {}
  return null;
}

async function syncStateFromServer() {
  if (!isHttpOrigin()) return false;
  try {
    const resp = await fetch("/api/state", { cache: "no-store" });
    if (!resp.ok) return false;
    const state = await resp.json();
    diskSyncEnabled = true;

    if (state.workouts && typeof state.workouts.days === "object") {
      workoutStore = state.workouts;
      localStorage.setItem(KEYS.TREINO, JSON.stringify(workoutStore));
    }
    if (state.links && Array.isArray(state.links.categories)) {
      linksData = state.links;
      localStorage.setItem(KEYS.LINKS, JSON.stringify(linksData));
    }
    if (state.projects && Array.isArray(state.projects.projects)) {
      projectsList = state.projects.projects;
    }
    if (state.projectNotes && typeof state.projectNotes === "object") {
      projectNotesMap = { ...projectNotesMap, ...state.projectNotes };
      localStorage.setItem(KEYS.PROJECT_NOTES, JSON.stringify(projectNotesMap));
    }
    if (Array.isArray(state.todos) && state.todos.length > 0) {
      todos = state.todos;
      localStorage.setItem(KEYS.TODOS, JSON.stringify(todos));
    }
    if (typeof state.notes === "string" && state.notes.length > 0) {
      quickNotesText = state.notes;
      localStorage.setItem(KEYS.NOTES, quickNotesText);
    }
    updateStorageStatusBadge("Disco Local (JSON) ✓");
    return true;
  } catch (_) {
    return false;
  }
}

function loadWorkoutStore() {
  try {
    const raw = localStorage.getItem(KEYS.TREINO);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    days: {}
  };
}
function saveWorkoutStore(data, { force = false } = {}) {
  data.updatedAt = new Date().toISOString();
  localStorage.setItem(KEYS.TREINO, JSON.stringify(data));
  const endpoint = force ? "/api/workouts?force=1" : "/api/workouts";
  apiPost(endpoint, data);
}
function ensureDay(store, iso) {
  if (!store.days[iso]) {
    store.days[iso] = {
      type: defaultDayType(iso),
      sets: { ex1: [false, false, false], ex2: [false, false, false], ex3: [false, false, false] },
      reps: { ex1: "10", ex2: "10", ex3: "12" }
    };
  }
  return store.days[iso];
}
function countDaySets(rec) {
  if (!rec || rec.type === "R") return 0;
  return ["ex1", "ex2", "ex3"].reduce((acc, k) => acc + (rec.sets?.[k]?.filter(Boolean).length || 0), 0);
}

async function initProjectsData() {
  if (Array.isArray(projectsList) && projectsList.length > 0) return;
  try {
    const resp = await fetch("./data/projects.json");
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data.projects)) {
        projectsList = data.projects;
      }
    }
  } catch (_) {}
}

async function initLinksData() {
  try {
    const saved = localStorage.getItem(KEYS.LINKS);
    if (saved) {
      linksData = JSON.parse(saved);
      return;
    }
  } catch (_) {}
  try {
    const resp = await fetch("./data/links.json");
    if (resp.ok) {
      linksData = await resp.json();
      return;
    }
  } catch (_) {}
  linksData = structuredClone(DEFAULT_LINKS_FALLBACK);
}
function saveLinksData() {
  localStorage.setItem(KEYS.LINKS, JSON.stringify(linksData));
  apiPost("/api/state/links", linksData);
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(KEYS.TODOS);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return [
    { id: "t1", text: "Revisar Java POO / DAO para prova de Terça (01/12)", done: false },
    { id: "t2", text: "Preparar Aula 12 de Excel (Turma 407)", done: false }
  ];
}
function saveTodos() {
  localStorage.setItem(KEYS.TODOS, JSON.stringify(todos));
  apiPost("/api/state/todos", todos);
}

/* =========================================================================
   NAVIGATION & GREETING
   ========================================================================= */
const TAB_LABELS = {
  hub: "HUB CENTRAL",
  projeto: "FICHA DO PROJETO",
  treino: "MICRO-TREINO • HALTERES FASE 1",
  notas: "AGENDA & NOTAS"
};

let hubToastTimer = null;
function showHubToast(msg, isError = false) {
  const el = document.getElementById("hubToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle("err", isError);
  el.classList.add("show");
  clearTimeout(hubToastTimer);
  hubToastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active =
      btn.dataset.tab === tabName ||
      (tabName === "projeto" && btn.dataset.tab === "hub") ||
      (tabName === "agente" && btn.dataset.tab === "agentes");
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.toggle("active", v.id === `view-${tabName}`);
  });
  const titleEl = document.getElementById("deckSectionTitle");
  if (titleEl) titleEl.textContent = TAB_LABELS[tabName] || "JERO HUB";
  if (tabName !== "projeto" && tabName !== "agente" && location.hash !== `#${tabName}`) {
    history.replaceState(null, "", `#${tabName}`);
  }
  if (tabName === "notas") {
    loadCalendarUpcoming(calendarDays, false);
    loadPendencias();
  }
  if (window.JeroLocalPlugin && typeof window.JeroLocalPlugin.onTabChange === "function") {
    window.JeroLocalPlugin.onTabChange(tabName);
  }
}

function loadLocalPluginScript() {
  return new Promise((resolve) => {
    const sc = document.createElement("script");
    sc.src = "./local/agents.js";
    sc.onload = () => {
      if (window.JeroLocalPlugin && typeof window.JeroLocalPlugin.init === "function") {
        window.JeroLocalPlugin.init({
          esc,
          switchTab,
          showHubToast,
          registerTabLabel: (k, v) => { TAB_LABELS[k] = v; },
        });
      }
      resolve(true);
    };
    sc.onerror = () => resolve(false);
    document.body.appendChild(sc);
  });
}

function openProjectView(projectId) {
  const proj = projectsList.find((p) => p.id === projectId);
  if (!proj) {
    switchTab("hub");
    return;
  }
  activeProjectId = proj.id;
  switchTab("projeto");
  if (location.hash !== `#projeto/${proj.id}`) {
    history.replaceState(null, "", `#projeto/${proj.id}`);
  }

  const titleKicker = document.getElementById("deckSectionTitle");
  if (titleKicker) titleKicker.textContent = `PROJETO • ${proj.title.toUpperCase()}`;

  document.getElementById("projTitle").textContent = proj.title;
  document.getElementById("projStack").textContent = proj.stack || "";
  document.getElementById("projSummary").textContent = proj.summary || "";

  const badge = document.getElementById("projStatusBadge");
  badge.textContent = proj.status || "Ativo";
  badge.className = `svc-pill ${proj.statusTone === "online" ? "online" : "offline"}`;

  renderProjectLinks(proj);

  const estWidget = document.getElementById("projEstagiosWidget");
  if (estWidget) {
    if (proj.widget === "estagios") {
      estWidget.style.display = "block";
      loadEstagiosStatus();
    } else {
      estWidget.style.display = "none";
    }
  }

  const noteArea = document.getElementById("projectNoteArea");
  const saveBadge = document.getElementById("projNoteSaveBadge");
  if (noteArea) noteArea.value = projectNotesMap[proj.id] || "";
  if (saveBadge) saveBadge.textContent = diskSyncEnabled ? "Salvo em disco ✓" : "Salvo local";
}

function renderProjectLinks(proj) {
  const grid = document.getElementById("projLinksGrid");
  if (!grid || !proj) return;
  grid.innerHTML = (proj.links || []).map((lk) => {
    const svc = lk.service ? devServicesStatus[lk.service] : null;
    const statusPill = svc
      ? `<span class="svc-pill ${svc.online ? "online" : "offline"}">${svc.online ? "● On" : "○ Off"}</span>`
      : (lk.tag ? `<span class="link-badge">${esc(lk.tag)}</span>` : "");
    const startBtn = (svc && !svc.online && svc.canStart)
      ? `<button class="svc-start-btn" data-start-service="${esc(lk.service)}" data-service-url="${esc(lk.url)}" title="Subir servidor local e abrir">▶ Subir</button>`
      : "";
    return `
      <div class="proj-link-card">
        <a class="proj-link-anchor" href="${esc(lk.url)}" target="_blank" rel="noopener">
          <span>${esc(lk.label)}</span>
          ${statusPill}
        </a>
        ${startBtn}
      </div>`;
  }).join("");
}

function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const greet = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const dateStr = now.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" });
  const timeStr = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  document.getElementById("greetingLine").textContent = `${greet}, Jeronimo • ${dateStr} • ${timeStr}`;
}

/* =========================================================================
   TAB 1: HUB RENDER & EDITOR
   ========================================================================= */
const HUB_COLLAPSE_KEY = "jero_hub_collapsed_cats_v1";
function getCollapsedHubCats() {
  try {
    return new Set(JSON.parse(localStorage.getItem(HUB_COLLAPSE_KEY) || "[]"));
  } catch {
    return new Set();
  }
}
function toggleHubCatCollapsed(catId) {
  const set = getCollapsedHubCats();
  if (set.has(catId)) set.delete(catId);
  else set.add(catId);
  localStorage.setItem(HUB_COLLAPSE_KEY, JSON.stringify([...set]));
}

function renderHub() {
  if (!linksData) return;

  // Optional filters (decluttered view omits redundant bars)
  const filtersEl = document.getElementById("categoryFilters");
  if (filtersEl) {
    const allChip = `<button class="cat-chip ${activeCategory === "all" ? "active" : ""}" data-cat="all">Todos</button>`;
    const catChips = linksData.categories
      .map((c) => `<button class="cat-chip ${activeCategory === c.id ? "active" : ""}" data-cat="${esc(c.id)}">${esc(c.icon)} ${esc(c.title.split("·")[0].trim())}</button>`)
      .join("");
    filtersEl.innerHTML = allChip + catChips;
  }

  const sideCatEl = document.getElementById("sideCategoryNav");
  if (sideCatEl) {
    sideCatEl.innerHTML = linksData.categories
      .map((c) => `<button class="side-quick-item ${activeCategory === c.id ? "active-cat" : ""}" data-side-cat="${esc(c.id)}"><span>${esc(c.icon)} ${esc(c.title.split("·")[0].trim())}</span><span class="side-count">${c.links.length}</span></button>`)
      .join("");
  }

  const q = searchQuery.trim().toLowerCase();
  const cards = [];

  for (const cat of linksData.categories) {
    if (activeCategory !== "all" && cat.id !== activeCategory) continue;
    const filteredLinks = cat.links.filter((lk) => {
      if (!diskSyncEnabled && (lk.localOnly || /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(lk.url || ""))) {
        return false;
      }
      if (!q) return true;
      const hay = `${lk.title} ${lk.subtitle || ""} ${lk.badge || ""} ${lk.tags || ""} ${cat.title}`.toLowerCase();
      return hay.includes(q);
    });
    if (q && filteredLinks.length === 0) continue;

    const linksHtml = filteredLinks.length
      ? filteredLinks.map((lk) => {
          const isInternal = lk.url.startsWith("#");
          const targetAttr = isInternal ? "" : 'target="_blank" rel="noopener"';
          const svc = lk.service ? devServicesStatus[lk.service] : null;
          const badgeOrStatus = svc
            ? `<span class="svc-pill ${svc.online ? "online" : "offline"}">${svc.online ? "● On" : "○ Off"}</span>`
            : (lk.badge ? `<span class="link-badge">${esc(lk.badge)}</span>` : "");
          const startBtn = (svc && !svc.online && svc.canStart)
            ? `<button class="svc-start-btn" data-start-service="${esc(lk.service)}" data-service-url="${esc(lk.url)}" title="Subir servidor local e abrir">▶</button>`
            : "";
          return `
            <div class="link-item" title="${esc(lk.subtitle || lk.title)}">
              <a class="link-anchor" href="${esc(lk.url)}" ${targetAttr} ${isInternal ? `data-internal-tab="${esc(lk.url.slice(1))}"` : ""}>
                <div class="link-top">
                  <span class="link-title">${esc(lk.title)}</span>
                  <span class="link-right-meta">${badgeOrStatus}</span>
                </div>
              </a>
              ${startBtn}
              <button class="link-edit-btn" data-edit-cat="${esc(cat.id)}" data-edit-id="${esc(lk.id)}" title="Editar atalho">✎</button>
            </div>`;
        }).join("")
      : `<div style="font-size:0.8rem;color:var(--muted);padding:6px 2px;">Nenhum link nesta categoria.</div>`;

    const collapsedSet = getCollapsedHubCats();
    const isCollapsed = !q && collapsedSet.has(cat.id);

    cards.push(`
      <article class="cat-card ${isCollapsed ? "is-collapsed" : ""}">
        <div class="cat-card-head">
          <button type="button" class="cat-card-toggle" data-toggle-cat="${esc(cat.id)}" aria-expanded="${!isCollapsed}" title="${isCollapsed ? "Expandir bloco" : "Minimizar bloco"}">
            <span class="cat-chevron" aria-hidden="true">${isCollapsed ? "▸" : "▾"}</span>
            <span class="cat-dot" style="background:${esc(cat.accent || "#38bdf8")}"></span>
            <span class="cat-card-title-text">${esc(cat.icon)} ${esc(cat.title)}</span>
            <span class="cat-count-pill">${filteredLinks.length}</span>
          </button>
          <button class="cat-add-mini" data-add-cat="${esc(cat.id)}" title="Adicionar atalho nesta categoria">＋</button>
        </div>
        <div class="link-list">${linksHtml}</div>
      </article>`);
  }

  document.getElementById("hubGrid").innerHTML = cards.length
    ? cards.join("")
    : `<div class="empty-state">Nenhum atalho encontrado para "<strong>${esc(searchQuery)}</strong>".</div>`;
}

function openLinkModal(catId = null, linkId = null) {
  const modal = document.getElementById("linkModal");
  const select = document.getElementById("fCategory");
  select.innerHTML = linksData.categories
    .map((c) => `<option value="${esc(c.id)}">${esc(c.icon)} ${esc(c.title)}</option>`)
    .join("");

  const delBtn = document.getElementById("btnDeleteLink");
  if (catId && linkId) {
    const cat = linksData.categories.find((c) => c.id === catId);
    const lk = cat?.links.find((l) => l.id === linkId);
    if (!lk) return;
    document.getElementById("linkModalTitle").textContent = "Editar Atalho";
    document.getElementById("editLinkCat").value = catId;
    document.getElementById("editLinkId").value = linkId;
    select.value = catId;
    document.getElementById("fTitle").value = lk.title || "";
    document.getElementById("fUrl").value = lk.url || "";
    document.getElementById("fSubtitle").value = lk.subtitle || "";
    document.getElementById("fBadge").value = lk.badge || "";
    document.getElementById("fTags").value = lk.tags || "";
    delBtn.style.display = "inline-block";
  } else {
    document.getElementById("linkModalTitle").textContent = "Novo Atalho";
    document.getElementById("editLinkCat").value = "";
    document.getElementById("editLinkId").value = "";
    if (catId) select.value = catId;
    document.getElementById("fTitle").value = "";
    document.getElementById("fUrl").value = "";
    document.getElementById("fSubtitle").value = "";
    document.getElementById("fBadge").value = "";
    document.getElementById("fTags").value = "";
    delBtn.style.display = "none";
  }
  modal.classList.add("open");
  setTimeout(() => document.getElementById("fTitle").focus(), 40);
}

/* =========================================================================
   TAB 2: MICRO-TREINO RENDER
   ========================================================================= */
function renderWorkout() {
  const todayISO = fmtISO(new Date());
  const dObj = parseISO(selectedISO);
  const dayRec = ensureDay(workoutStore, selectedISO);

  // Mini pill no header (sempre reflete HOJE)
  const todayRec = ensureDay(workoutStore, todayISO);
  const todayDone = countDaySets(todayRec);
  const miniPill = document.getElementById("workoutMiniPill");
  const miniTxt = document.getElementById("miniPillText");
  if (todayRec.type === "R") {
    miniTxt.textContent = "Descanso";
    miniPill.classList.remove("done");
  } else {
    miniTxt.textContent = `Dia ${todayRec.type} • ${todayDone}/9`;
    miniPill.classList.toggle("done", todayDone === 9);
  }
  const sideTreino = document.getElementById("sideTreinoCount");
  if (sideTreino) sideTreino.textContent = todayRec.type === "R" ? "Rest" : `${todayDone}/9`;

  const pretty = dObj.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  document.getElementById("dateLabel").textContent = selectedISO === todayISO ? `Hoje • ${pretty}` : pretty;

  ["A", "B", "R"].forEach((t) => {
    document.getElementById("btnDay" + t).className = "day-pill" + (dayRec.type === t ? " active-" + t : "");
  });
  document.getElementById("btnToggleGuide").textContent = compactMode ? "🖼️ Mostrar Guia" : "⚡ Compacto";

  const doneCount = countDaySets(dayRec);
  const btnRound = document.getElementById("btnRound");
  btnRound.className = "round-btn" + (dayRec.type === "B" ? " day-b-btn" : "");
  btnRound.disabled = dayRec.type === "R" || doneCount >= 9;

  const pct = dayRec.type === "R" ? 100 : Math.round((doneCount / 9) * 100);
  const bar = document.getElementById("barFill");
  bar.style.width = pct + "%";
  bar.className = "bar-fill" + (dayRec.type === "B" ? " day-b" : "") + (doneCount === 9 ? " complete" : "");

  const pText = document.getElementById("progressText");
  const chip = document.getElementById("statusChip");
  if (dayRec.type === "R") {
    pText.innerHTML = "<strong>Dia de Descanso</strong> — recuperação muscular";
    chip.textContent = "Descanso";
    chip.className = "status-chip";
  } else {
    pText.innerHTML = `<strong>${doneCount} / 9</strong> séries concluídas (${pct}%)`;
    if (doneCount === 9) {
      chip.textContent = "✅ Meta batida!";
      chip.className = "status-chip done";
    } else if (doneCount > 0) {
      chip.textContent = `Faltam ${9 - doneCount} séries`;
      chip.className = "status-chip partial";
    } else {
      chip.textContent = "Aguardando 1ª série";
      chip.className = "status-chip";
    }
  }

  const container = document.getElementById("workoutContainer");
  if (dayRec.type === "R") {
    container.innerHTML = `
      <div class="rest-banner">
        <strong>Dia de descanso programado 🧘</strong>
        Os músculos crescem e fortalecem na recuperação. Se quiser treinar hoje mesmo assim, clique em <b>DIA A</b> ou <b>DIA B</b> acima.
      </div>`;
  } else {
    const plan = WORKOUT_PLANS[dayRec.type];
    container.innerHTML = `<div class="ex-list">${plan.exercises.map((ex) => {
      const sArr = dayRec.sets[ex.id] || [false, false, false];
      const allDone = sArr.every(Boolean);
      const repsVal = dayRec.reps?.[ex.id] ?? ex.defaultReps;
      return `
        <div class="ex-card ${allDone ? "all-done" : ""} ${compactMode ? "compact" : ""}">
          ${compactMode ? "" : `
          <div class="ex-media" data-zoom-src="${ex.img}" data-cap="${ex.num}. ${esc(ex.name)}">
            <img src="${ex.img}" alt="${esc(ex.name)}" loading="lazy" />
            <span class="zoom-hint">🔍 ampliar</span>
          </div>`}
          <div class="ex-content">
            <div class="ex-header">
              <div class="ex-title-wrap">
                <span class="ex-num ${dayRec.type === "B" ? "b" : ""}">${ex.num}</span>
                <span class="ex-name">${esc(ex.name)}</span>
                <span class="muscle-tag">${esc(ex.muscle)}</span>
              </div>
              <label class="reps-wrap" title="Meta: ${ex.range}">
                Reps: <input type="text" value="${esc(repsVal)}" data-reps="${ex.id}" />
              </label>
            </div>
            ${compactMode ? "" : `
            <ul class="cues-list">
              <li><strong>Posição:</strong> ${esc(ex.cues.pos)}</li>
              <li><strong>Movimento:</strong> ${esc(ex.cues.mov)}</li>
              <li class="breath"><strong>Respiração:</strong> ${esc(ex.cues.resp)}</li>
              <li class="warn"><strong>Evite:</strong> ${esc(ex.cues.evite)}</li>
            </ul>`}
            <div class="sets-row">
              ${[0, 1, 2].map((idx) => `
                <button class="set-btn ${sArr[idx] ? "checked" : ""}" data-ex="${ex.id}" data-idx="${idx}">
                  <span class="set-dot">${sArr[idx] ? "✓" : ""}</span>
                  Série ${idx + 1}
                </button>`).join("")}
            </div>
          </div>
        </div>`;
    }).join("")}</div>`;
  }

  renderHeatmap(todayISO);
}

function renderHeatmap(todayISO) {
  let totalSets = 0;
  let fullDays = 0;
  Object.values(workoutStore.days).forEach((rec) => {
    const c = countDaySets(rec);
    totalSets += c;
    if (rec.type !== "R" && c === 9) fullDays++;
  });

  let streak = 0;
  const cursor = parseISO(todayISO);
  for (let i = 0; i < 365; i++) {
    const iso = fmtISO(cursor);
    const rec = workoutStore.days[iso];
    const t = rec ? rec.type : defaultDayType(iso);
    if (t === "R") { cursor.setDate(cursor.getDate() - 1); continue; }
    const c = rec ? countDaySets(rec) : 0;
    if (c > 0) { streak++; cursor.setDate(cursor.getDate() - 1); }
    else if (i === 0) { cursor.setDate(cursor.getDate() - 1); continue; }
    else break;
  }

  const loggedISOs = Object.keys(workoutStore.days).filter((k) => countDaySets(workoutStore.days[k]) > 0).sort();
  const firstLogged = loggedISOs[0] || todayISO;
  let possible14 = 0, done14 = 0;
  for (let i = 0; i < 14; i++) {
    const d = parseISO(todayISO);
    d.setDate(d.getDate() - i);
    const iso = fmtISO(d);
    if (iso < firstLogged) break;
    const rec = workoutStore.days[iso];
    const t = rec ? rec.type : defaultDayType(iso);
    if (t === "R") continue;
    possible14 += 9;
    done14 += rec ? countDaySets(rec) : 0;
  }
  const rate14 = possible14 > 0 ? Math.round((done14 / possible14) * 100) : 0;

  document.getElementById("kpiStreak").textContent = streak;
  document.getElementById("kpiFull").textContent = fullDays;
  document.getElementById("kpiSets").textContent = totalSets;
  document.getElementById("kpiRate").textContent = rate14 + "%";

  const today = parseISO(todayISO);
  const dowMon0 = (today.getDay() + 6) % 7;
  const endSunday = new Date(today);
  endSunday.setDate(today.getDate() + (6 - dowMon0));
  const startMonday = new Date(endSunday);
  startMonday.setDate(endSunday.getDate() - 27);
  const dowNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

  const cells = [];
  for (let i = 0; i < 28; i++) {
    const d = new Date(startMonday);
    d.setDate(startMonday.getDate() + i);
    const iso = fmtISO(d);
    const rec = workoutStore.days[iso];
    const t = rec ? rec.type : defaultDayType(iso);
    const c = rec ? countDaySets(rec) : 0;
    const isFuture = iso > todayISO;

    let cls = "";
    let scoreText = `${t} • ${c}/9`;
    if (isFuture) { cls = "st-future"; scoreText = t === "R" ? "Desc." : `Dia ${t}`; }
    else if (t === "R") { cls = "st-rest"; scoreText = "Desc."; }
    else if (c === 9) cls = "st-full";
    else if (c > 0) cls = "st-partial";
    else if (iso >= firstLogged && iso < todayISO) { cls = "st-missed"; scoreText = "0/9"; }
    else scoreText = iso === todayISO ? `${t} • 0/9` : "—";

    const sel = iso === selectedISO ? "selected" : "";
    cells.push(`
      <div class="hm-cell ${cls} ${sel}" ${isFuture ? "" : `data-iso="${iso}"`}>
        <div class="hm-dow">${dowNames[i % 7]}</div>
        <div class="hm-day">${String(d.getDate()).padStart(2, "0")}</div>
        <div class="hm-score">${scoreText}</div>
      </div>`);
  }
  document.getElementById("heatmap").innerHTML = cells.join("");
}

/* =========================================================================
   TAB 3: NOTAS & CHECKLIST
   ========================================================================= */
function renderTodos() {
  const list = document.getElementById("todoList");
  if (!list) return;
  if (!todos.length) {
    list.innerHTML = `<li style="color:var(--muted);font-size:0.84rem;padding:8px 4px;">Nenhuma tarefa rápida pendente.</li>`;
    return;
  }
  list.innerHTML = todos.map((t) => `
    <li class="todo-item ${t.done ? "done" : ""}">
      <input type="checkbox" data-todo-toggle="${esc(t.id)}" ${t.done ? "checked" : ""} />
      <span class="todo-txt">${esc(t.text)}</span>
      <button class="todo-del" data-todo-del="${esc(t.id)}" title="Remover">✕</button>
    </li>`).join("");
}

/* =========================================================================
   EVENT WIRING
   ========================================================================= */
function bindEvents() {
  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.getElementById("workoutMiniPill").addEventListener("click", () => switchTab("treino"));

  // Hub search & shortcuts
  const searchInput = document.getElementById("hubSearch");
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderHub();
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = document.querySelector("#hubGrid .link-anchor");
      if (first) first.click();
    } else if (e.key === "Escape") {
      searchInput.value = "";
      searchQuery = "";
      renderHub();
      searchInput.blur();
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      switchTab("hub");
      searchInput.focus();
      searchInput.select();
    }
  });

  const catFiltersEl = document.getElementById("categoryFilters");
  if (catFiltersEl) {
    catFiltersEl.addEventListener("click", (e) => {
      const chip = e.target.closest(".cat-chip");
      if (!chip) return;
      activeCategory = chip.dataset.cat;
      renderHub();
    });
  }

  document.getElementById("hubGrid").addEventListener("click", async (e) => {
    const toggleCatBtn = e.target.closest("[data-toggle-cat]");
    if (toggleCatBtn) {
      e.preventDefault();
      toggleHubCatCollapsed(toggleCatBtn.dataset.toggleCat);
      renderHub();
      return;
    }
    const startBtn = e.target.closest("[data-start-service]");
    if (startBtn) {
      e.preventDefault();
      const serviceId = startBtn.dataset.startService;
      const serviceUrl = startBtn.dataset.serviceUrl;
      startBtn.disabled = true;
      startBtn.textContent = "⏳ Subindo...";
      const res = await apiPost("/api/dev/start", { service: serviceId });
      setTimeout(async () => {
        await fetchDevServices();
        renderHub();
        if (res && res.ok && serviceUrl) {
          window.open(serviceUrl, "_blank", "noopener");
        }
      }, 1800);
      return;
    }
    const editBtn = e.target.closest("[data-edit-id]");
    if (editBtn) {
      openLinkModal(editBtn.dataset.editCat, editBtn.dataset.editId);
      return;
    }
    const addBtn = e.target.closest("[data-add-cat]");
    if (addBtn) {
      openLinkModal(addBtn.dataset.addCat, null);
      return;
    }
    const internalLink = e.target.closest("[data-internal-tab]");
    if (internalLink) {
      e.preventDefault();
      const target = internalLink.dataset.internalTab;
      if (target.startsWith("projeto/")) {
        openProjectView(target.slice("projeto/".length));
      } else {
        switchTab(target);
      }
    }
  });

  // Project Detail View controls
  const btnBackHub = document.getElementById("btnBackToHub");
  if (btnBackHub) {
    btnBackHub.addEventListener("click", () => {
      activeProjectId = null;
      switchTab("hub");
    });
  }

  const projLinksGrid = document.getElementById("projLinksGrid");
  if (projLinksGrid) {
    projLinksGrid.addEventListener("click", async (e) => {
      const startBtn = e.target.closest("[data-start-service]");
      if (!startBtn) return;
      e.preventDefault();
      const serviceId = startBtn.dataset.startService;
      const serviceUrl = startBtn.dataset.serviceUrl;
      startBtn.disabled = true;
      startBtn.textContent = "⏳...";
      const res = await apiPost("/api/dev/start", { service: serviceId });
      setTimeout(async () => {
        await fetchDevServices();
        const curProj = projectsList.find((p) => p.id === activeProjectId);
        if (curProj) renderProjectLinks(curProj);
        if (res && res.ok && serviceUrl) {
          window.open(serviceUrl, "_blank", "noopener");
        }
      }, 1800);
    });
  }

  const projNoteEl = document.getElementById("projectNoteArea");
  const projNoteBadge = document.getElementById("projNoteSaveBadge");
  let projNoteTimer = null;
  if (projNoteEl) {
    projNoteEl.addEventListener("input", () => {
      if (!activeProjectId) return;
      if (projNoteBadge) projNoteBadge.textContent = "Salvando...";
      clearTimeout(projNoteTimer);
      const pid = activeProjectId;
      projNoteTimer = setTimeout(async () => {
        projectNotesMap[pid] = projNoteEl.value;
        localStorage.setItem(KEYS.PROJECT_NOTES, JSON.stringify(projectNotesMap));
        const saved = await apiPost("/api/state/project-notes", { projectId: pid, note: projNoteEl.value });
        if (projNoteBadge) projNoteBadge.textContent = saved ? "Salvo em disco ✓" : "Salvo local ✓";
      }, 280);
    });
  }

  // Theme toggles & sidebar category jump
  const btnThemeSide = document.getElementById("btnToggleTheme");
  if (btnThemeSide) btnThemeSide.addEventListener("click", toggleTheme);
  const btnThemeTop = document.getElementById("btnToggleThemeTop");
  if (btnThemeTop) btnThemeTop.addEventListener("click", toggleTheme);
  const btnThemeMob = document.getElementById("btnToggleThemeMobile");
  if (btnThemeMob) btnThemeMob.addEventListener("click", toggleTheme);

  const sideCatNav = document.getElementById("sideCategoryNav");
  if (sideCatNav) {
    sideCatNav.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-side-cat]");
      if (!btn) return;
      const targetCat = btn.dataset.sideCat;
      activeCategory = activeCategory === targetCat ? "all" : targetCat;
      switchTab("hub");
      renderHub();
    });
  }

  // Estágios Tracker (Track 034)
  const btnRefreshEst = document.getElementById("btnRefreshEstagios");
  if (btnRefreshEst) {
    btnRefreshEst.addEventListener("click", () => loadEstagiosStatus());
  }
  const btnRunScan = document.getElementById("btnRunEstagiosScan");
  if (btnRunScan) {
    btnRunScan.addEventListener("click", () => triggerEstagiosScan());
  }

  // Google Calendar controls (Agenda & Notas)
  document.querySelectorAll("[data-cal-days]").forEach((btn) => {
    btn.addEventListener("click", () => {
      calendarDays = Number(btn.dataset.calDays) || 7;
      document.querySelectorAll("[data-cal-days]").forEach((b) => b.classList.toggle("active-range", b === btn));
      loadCalendarUpcoming(calendarDays, false);
    });
  });
  const btnRefCal = document.getElementById("btnRefreshCal");
  if (btnRefCal) {
    btnRefCal.addEventListener("click", () => loadCalendarUpcoming(calendarDays, true));
  }

  // Pendências & Ideias (SSOT HQ)
  const pendTabs = document.getElementById("pendSectionTabs");
  if (pendTabs) {
    pendTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pend-sec]");
      if (!btn) return;
      activePendSection = btn.dataset.pendSec;
      pendTabs.querySelectorAll("[data-pend-sec]").forEach((b) => b.classList.toggle("active-range", b === btn));
      renderPendencias();
    });
  }
  const btnRefPend = document.getElementById("btnRefreshPend");
  if (btnRefPend) btnRefPend.addEventListener("click", () => loadPendencias());

  const btnArchAll = document.getElementById("btnArchiveDonePend");
  if (btnArchAll) {
    btnArchAll.addEventListener("click", async () => {
      const n = pendenciasData?.totalDone || 0;
      if (!n) return;
      if (!confirm(`Arquivar ${n} item(ns) concluído(s) no histórico de PENDENCIAS_E_IDEIAS.md?`)) return;
      const res = await apiPost("/api/pendencias/archive", {});
      if (res && res.pendencias) {
        pendenciasData = res.pendencias;
        renderPendencias();
      }
    });
  }

  const pendListEl = document.getElementById("pendenciasList");
  if (pendListEl) {
    pendListEl.addEventListener("change", async (e) => {
      const cb = e.target.closest("[data-pend-line]");
      if (!cb) return;
      const lineIdx = Number(cb.dataset.pendLine);
      const res = await apiPost("/api/pendencias/toggle", { line: lineIdx });
      if (res && res.pendencias) {
        pendenciasData = res.pendencias;
        renderPendencias();
      }
    });
    pendListEl.addEventListener("click", async (e) => {
      const archBtn = e.target.closest("[data-pend-archive]");
      if (archBtn) {
        e.preventDefault();
        e.stopPropagation();
        const lineIdx = Number(archBtn.dataset.pendArchive);
        const res = await apiPost("/api/pendencias/archive", { line: lineIdx });
        if (res && res.pendencias) {
          pendenciasData = res.pendencias;
          renderPendencias();
        }
        return;
      }
      const mvBtn = e.target.closest("[data-pend-move]");
      if (!mvBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const lineIdx = Number(mvBtn.dataset.pendMoveLine);
      const target = mvBtn.dataset.pendMove;
      const curSec = mvBtn.dataset.pendCurrent;
      if (target === curSec) return;
      const res = await apiPost("/api/pendencias/move", { line: lineIdx, target });
      if (res && res.pendencias) {
        pendenciasData = res.pendencias;
        renderPendencias();
      }
    });
  }

  const pendForm = document.getElementById("pendAddForm");
  if (pendForm) {
    pendForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const inp = document.getElementById("pendAddInput");
      const txt = inp.value.trim();
      if (!txt) return;
      const targetSec = activePendSection === "todas" ? "ideias" : activePendSection;
      const res = await apiPost("/api/pendencias/add", { section: targetSec, text: txt });
      if (res && res.pendencias) {
        pendenciasData = res.pendencias;
        inp.value = "";
        renderPendencias();
      }
    });
  }

  // Link Modal
  const linkModal = document.getElementById("linkModal");
  document.getElementById("btnAddLink").addEventListener("click", () => openLinkModal());
  document.getElementById("closeLinkModal").addEventListener("click", () => linkModal.classList.remove("open"));
  document.getElementById("cancelLinkModal").addEventListener("click", () => linkModal.classList.remove("open"));
  linkModal.addEventListener("click", (e) => { if (e.target === linkModal) linkModal.classList.remove("open"); });

  document.getElementById("linkForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const oldCatId = document.getElementById("editLinkCat").value;
    const oldLinkId = document.getElementById("editLinkId").value;
    const targetCatId = document.getElementById("fCategory").value;
    const payload = {
      id: oldLinkId || "lk_" + Date.now(),
      title: document.getElementById("fTitle").value.trim(),
      url: document.getElementById("fUrl").value.trim(),
      subtitle: document.getElementById("fSubtitle").value.trim(),
      badge: document.getElementById("fBadge").value.trim(),
      tags: document.getElementById("fTags").value.trim()
    };

    if (oldCatId && oldLinkId) {
      const oldCat = linksData.categories.find((c) => c.id === oldCatId);
      if (oldCat) oldCat.links = oldCat.links.filter((l) => l.id !== oldLinkId);
    }
    const targetCat = linksData.categories.find((c) => c.id === targetCatId);
    if (targetCat) targetCat.links.push(payload);
    saveLinksData();
    linkModal.classList.remove("open");
    renderHub();
  });

  document.getElementById("btnDeleteLink").addEventListener("click", () => {
    const oldCatId = document.getElementById("editLinkCat").value;
    const oldLinkId = document.getElementById("editLinkId").value;
    const cat = linksData.categories.find((c) => c.id === oldCatId);
    if (cat) {
      cat.links = cat.links.filter((l) => l.id !== oldLinkId);
      saveLinksData();
      linkModal.classList.remove("open");
      renderHub();
    }
  });

  // Workout controls
  document.getElementById("prevDay").addEventListener("click", () => {
    const d = parseISO(selectedISO); d.setDate(d.getDate() - 1); selectedISO = fmtISO(d); renderWorkout();
  });
  document.getElementById("nextDay").addEventListener("click", () => {
    const todayISO = fmtISO(new Date());
    if (selectedISO >= todayISO) return;
    const d = parseISO(selectedISO); d.setDate(d.getDate() + 1); selectedISO = fmtISO(d); renderWorkout();
  });
  document.getElementById("goToday").addEventListener("click", () => { selectedISO = fmtISO(new Date()); renderWorkout(); });
  document.getElementById("btnToggleGuide").addEventListener("click", () => { compactMode = !compactMode; renderWorkout(); });
  document.querySelectorAll(".day-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const rec = ensureDay(workoutStore, selectedISO);
      rec.type = btn.dataset.day;
      saveWorkoutStore(workoutStore);
      renderWorkout();
    });
  });
  document.getElementById("btnRound").addEventListener("click", () => {
    const rec = ensureDay(workoutStore, selectedISO);
    if (rec.type === "R") return;
    ["ex1", "ex2", "ex3"].forEach((k) => {
      const next = rec.sets[k].indexOf(false);
      if (next !== -1) rec.sets[k][next] = true;
    });
    saveWorkoutStore(workoutStore);
    renderWorkout();
  });

  const lightbox = document.getElementById("lightbox");
  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));
  document.getElementById("workoutContainer").addEventListener("click", (e) => {
    const setBtn = e.target.closest(".set-btn");
    if (setBtn) {
      const rec = ensureDay(workoutStore, selectedISO);
      rec.sets[setBtn.dataset.ex][Number(setBtn.dataset.idx)] = !rec.sets[setBtn.dataset.ex][Number(setBtn.dataset.idx)];
      saveWorkoutStore(workoutStore);
      renderWorkout();
      return;
    }
    const media = e.target.closest(".ex-media");
    if (media) {
      document.getElementById("lightboxImg").src = media.dataset.zoomSrc;
      document.getElementById("lightboxCap").textContent = media.dataset.cap;
      lightbox.classList.add("open");
    }
  });
  document.getElementById("workoutContainer").addEventListener("input", (e) => {
    const inp = e.target.closest("input[data-reps]");
    if (!inp) return;
    const rec = ensureDay(workoutStore, selectedISO);
    rec.reps[inp.dataset.reps] = inp.value;
    saveWorkoutStore(workoutStore);
  });
  document.getElementById("heatmap").addEventListener("click", (e) => {
    const cell = e.target.closest(".hm-cell[data-iso]");
    if (!cell) return;
    selectedISO = cell.dataset.iso;
    renderWorkout();
  });

  // Notes & Todos
  const notesEl = document.getElementById("quickNotes");
  const saveBadge = document.getElementById("notesSaveBadge");
  notesEl.value = quickNotesText;
  let noteTimer = null;
  notesEl.addEventListener("input", () => {
    saveBadge.textContent = "Salvando...";
    clearTimeout(noteTimer);
    noteTimer = setTimeout(async () => {
      quickNotesText = notesEl.value;
      localStorage.setItem(KEYS.NOTES, quickNotesText);
      const saved = await apiPost("/api/state/notes", { notes: quickNotesText });
      saveBadge.textContent = saved ? "Salvo em disco ✓" : "Salvo local ✓";
    }, 250);
  });

  const todoForm = document.getElementById("todoForm");
  if (todoForm) {
    todoForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("todoInput");
      const txt = inp.value.trim();
      if (!txt) return;
      todos.unshift({ id: "t_" + Date.now(), text: txt, done: false });
      saveTodos();
      inp.value = "";
      renderTodos();
    });
  }
  const todoListEl = document.getElementById("todoList");
  if (todoListEl) {
    todoListEl.addEventListener("click", (e) => {
      const tog = e.target.closest("[data-todo-toggle]");
      if (tog) {
        const item = todos.find((t) => t.id === tog.dataset.todoToggle);
        if (item) { item.done = !item.done; saveTodos(); renderTodos(); }
        return;
      }
      const del = e.target.closest("[data-todo-del]");
      if (del) {
        todos = todos.filter((t) => t.id !== del.dataset.todoDel);
        saveTodos();
        renderTodos();
      }
    });
  }
  const clearDoneBtn = document.getElementById("btnClearDone");
  if (clearDoneBtn) {
    clearDoneBtn.addEventListener("click", () => {
      todos = todos.filter((t) => !t.done);
      saveTodos();
      renderTodos();
    });
  }

  // Backup Modal
  const backupModal = document.getElementById("backupModal");
  document.getElementById("btnBackupModal").addEventListener("click", () => backupModal.classList.add("open"));
  const btnBackupMob = document.getElementById("btnBackupModalMobile");
  if (btnBackupMob) btnBackupMob.addEventListener("click", () => backupModal.classList.add("open"));

  // Sidebar toggle (Desktop) + Ctrl+B shortcut
  document.getElementById("btnToggleSidebar")?.addEventListener("click", toggleSidebar);
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      toggleSidebar();
    }
  });

  document.getElementById("closeBackupModal").addEventListener("click", () => backupModal.classList.remove("open"));
  backupModal.addEventListener("click", (e) => { if (e.target === backupModal) backupModal.classList.remove("open"); });

  function downloadJSON(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  document.getElementById("btnExportAll").addEventListener("click", () => {
    downloadJSON({
      app: "jero-hub",
      version: 1,
      exportedAt: new Date().toISOString(),
      links: linksData,
      treino: workoutStore,
      todos,
      notes: notesEl.value
    }, `jero_hub_backup_${fmtISO(new Date())}.json`);
  });

  document.getElementById("btnExportTreino").addEventListener("click", () => {
    downloadJSON(workoutStore, `historico_micro_treino_${fmtISO(new Date())}.json`);
  });

  document.getElementById("btnImportAll").addEventListener("click", () => {
    document.getElementById("fileImportAny").click();
  });

  document.getElementById("fileImportAny").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (parsed.app === "jero-hub") {
          if (parsed.links) { linksData = parsed.links; saveLinksData(); }
          if (parsed.treino) { workoutStore = parsed.treino; saveWorkoutStore(workoutStore, { force: true }); }
          if (Array.isArray(parsed.todos)) { todos = parsed.todos; saveTodos(); }
          if (typeof parsed.notes === "string") {
            quickNotesText = parsed.notes;
            notesEl.value = parsed.notes;
            localStorage.setItem(KEYS.NOTES, parsed.notes);
            apiPost("/api/state/notes", { notes: parsed.notes });
          }
        } else if (parsed && typeof parsed.days === "object") {
          // Compatibilidade direta com tracker.html!
          workoutStore = parsed;
          saveWorkoutStore(workoutStore, { force: true });
        } else {
          throw new Error("Formato JSON não reconhecido.");
        }
        renderHub();
        renderWorkout();
        renderTodos();
        backupModal.classList.remove("open");
        alert("Backup importado com sucesso!");
      } catch (err) {
        alert("Erro ao importar: " + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("btnResetLinks").addEventListener("click", async () => {
    if (!confirm("Restaurar os atalhos padrão do Jero Hub?")) return;
    localStorage.removeItem(KEYS.LINKS);
    await initLinksData();
    renderHub();
    backupModal.classList.remove("open");
  });
}

/* =========================================================================
   DEV SERVICES STATUS & ESTÁGIOS TRACKER (TRACK 034)
   ========================================================================= */
async function fetchDevServices() {
  if (!isHttpOrigin()) return;
  try {
    const resp = await fetch("/api/dev/services", { cache: "no-store" });
    if (resp.ok) {
      devServicesStatus = await resp.json();
      document.querySelectorAll("[data-side-svc]").forEach((dot) => {
        const key = dot.getAttribute("data-side-svc");
        const svc = devServicesStatus[key];
        if (!svc) return;
        dot.classList.toggle("online", Boolean(svc.online));
        dot.classList.toggle("offline", !svc.online);
      });
    }
  } catch (_) {}
}

async function loadEstagiosStatus() {
  if (!isHttpOrigin()) return;
  try {
    const resp = await fetch("/api/estagios/status", { cache: "no-store" });
    if (!resp.ok) return;
    estagiosData = await resp.json();
    renderEstagios();

    if (estagiosData?.scan?.running) {
      if (!estagiosPollTimer) {
        estagiosPollTimer = setInterval(loadEstagiosStatus, 2500);
      }
    } else if (estagiosPollTimer) {
      clearInterval(estagiosPollTimer);
      estagiosPollTimer = null;
    }
  } catch (_) {}
}

async function triggerEstagiosScan() {
  const btn = document.getElementById("btnRunEstagiosScan");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ Iniciando varredura...";
  }
  try {
    const resp = await fetch("/api/estagios/scan", { method: "POST" });
    if (resp.ok) {
      const data = await resp.json();
      if (data.status) {
        estagiosData = data.status;
        renderEstagios();
      }
      if (!estagiosPollTimer) {
        estagiosPollTimer = setInterval(loadEstagiosStatus, 2500);
      }
    }
  } catch (_) {}
}

function renderEstagios() {
  if (!estagiosData) return;
  const d = estagiosData;
  const k = d.kpis || {};

  const lastEl = document.getElementById("estagiosLastScan");
  if (lastEl) lastEl.textContent = `Última varredura: ${d.ultimaVarredura || "Não registrada"} • Histórico total: ${k.totalHistorico || 0} disparos`;

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val ?? 0); };
  setVal("estKpiFortaleza", k.fortalezaMapeadas);
  setVal("estKpiRemotas", k.remotasMapeadas);
  setVal("estKpiProntas", k.prontasEnvio);
  setVal("estKpiTrava", k.emTrava14d);
  setVal("estProntasCount", `${k.prontasEnvio || 0} empresas`);
  setVal("estHistTotal", `${k.totalHistorico || 0} registros`);
  setVal("sideEstagiosCount", k.prontasEnvio ? `${k.prontasEnvio}✉️` : "034");

  const btnScan = document.getElementById("btnRunEstagiosScan");
  const scanBox = document.getElementById("estagiosScanBox");
  if (scanBox && d.scan && (d.scan.running || (d.scan.logLines && d.scan.logLines.length > 0))) {
    scanBox.style.display = "block";
    document.getElementById("estagiosScanTitle").textContent = d.scan.running
      ? "⏳ Varredura em andamento (rastreador_vagas.py)..."
      : `✅ Última execução pelo Hub (exit=${d.scan.lastExitCode})`;
    document.getElementById("estagiosScanMeta").textContent = d.scan.finishedAt || d.scan.startedAt || "";
    document.getElementById("estagiosScanLog").textContent = (d.scan.logLines || []).join("\n");
  }
  if (btnScan) {
    btnScan.disabled = Boolean(d.scan?.running);
    btnScan.textContent = d.scan?.running ? "⏳ Buscando vagas..." : "🔍 Iniciar Busca de Estágios";
  }

  const radarBox = document.getElementById("estagiosRadarBox");
  if (radarBox) {
    if (d.retornosRadar && d.retornosRadar.length > 0) {
      radarBox.style.display = "block";
      radarBox.innerHTML = `<strong>🔔 Radar de Retornos (${d.retornosRadar.length})</strong>` +
        d.retornosRadar.map((r) => `<div>• ${esc(r)}</div>`).join("");
    } else {
      radarBox.style.display = "none";
    }
  }

  const portaisEl = document.getElementById("estagiosPortais");
  if (portaisEl) {
    portaisEl.innerHTML = (d.portais || []).map((p) =>
      `<a class="portal-chip" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)} <small>${esc(p.tag)}</small></a>`
    ).join("");
  }

  const prontasEl = document.getElementById("estProntasList");
  if (prontasEl) {
    prontasEl.innerHTML = (d.prontasEnvio || []).length
      ? d.prontasEnvio.map((p) => `
          <div class="est-row">
            <div>
              <div class="est-row-title">${esc(p.empresa)}</div>
              <div class="est-row-sub">${esc(p.cargo)} • ${esc(p.local)}</div>
            </div>
            ${p.url ? `<a class="est-tag link-btn" href="${esc(p.url)}">Enviar</a>` : `<span class="est-tag free">Pronta</span>`}
          </div>`).join("")
      : `<div class="est-row-sub">Nenhuma empresa pendente de disparo direto.</div>`;
  }

  const vagasEl = document.getElementById("estVagasList");
  if (vagasEl) {
    const combinadas = [...(d.vagasFortaleza || []).slice(0, 5), ...(d.vagasRemotas || []).slice(0, 4)];
    vagasEl.innerHTML = combinadas.length
      ? combinadas.map((v) => `
          <div class="est-row">
            <div>
              <div class="est-row-title">${esc(v.empresa)} — ${esc(v.cargo)}</div>
              <div class="est-row-sub">${esc(v.id)} • ${esc(v.canal)}</div>
            </div>
            ${v.url ? `<a class="est-tag link-btn" href="${esc(v.url)}" target="_blank" rel="noopener">Abrir</a>` : ""}
          </div>`).join("")
      : `<div class="est-row-sub">Sem vagas mapeadas no dashboard.</div>`;
  }

  const dispEl = document.getElementById("estDisparosList");
  if (dispEl) {
    const recentes = (d.ultimosDisparos || []).slice(0, 6);
    dispEl.innerHTML = recentes.length
      ? recentes.map((it) => `
          <div class="est-row">
            <div>
              <div class="est-row-title">${esc(it.company)}</div>
              <div class="est-row-sub">Enviado em ${esc(it.sentAt)}</div>
            </div>
            ${it.diasRestantes > 0
              ? `<span class="est-tag lock">🔒 ${it.diasRestantes}d</span>`
              : `<span class="est-tag free">✓ Livre</span>`}
          </div>`).join("")
      : `<div class="est-row-sub">Nenhum disparo registrado no histórico.</div>`;
  }
}

/* =========================================================================
   GOOGLE CALENDAR WIDGET (VIA GCAL-CLI)
   ========================================================================= */
async function loadCalendarUpcoming(days = 7, force = false) {
  const box = document.getElementById("calendarList");
  if (!isHttpOrigin() || !box) return;
  if (!diskSyncEnabled) {
    box.innerHTML = `<div class="est-row-sub">Modo Online PWA — agenda ao vivo disponível no servidor local (PC). <a href="https://calendar.google.com/calendar/u/0/r/week" target="_blank" rel="noopener" style="color:var(--accent);">Abrir Google Calendar ↗</a></div>`;
    return;
  }
  if (force || !calendarData) {
    box.innerHTML = `<div class="est-row-sub">Consultando Google Calendar (${days} dias)...</div>`;
  }
  try {
    const resp = await fetch(`/api/calendar/upcoming?days=${days}&force=${force ? 1 : 0}`, { cache: "no-store" });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    calendarData = await resp.json();
    renderCalendar();
  } catch (err) {
    box.innerHTML = `<div class="est-row-sub">Não foi possível carregar o Google Calendar agora (${esc(err.message)}).</div>`;
  }
}

function renderCalendar() {
  const box = document.getElementById("calendarList");
  if (!box || !calendarData) return;

  if (!calendarData.ok) {
    box.innerHTML = `<div class="est-row-sub">⚠️ ${esc(calendarData.error || "Falha ao ler agenda.")}</div>`;
    return;
  }

  const events = calendarData.events || [];
  const sideBadge = document.getElementById("sideCalCount");
  if (sideBadge) {
    sideBadge.style.display = events.length ? "inline-block" : "none";
    sideBadge.textContent = String(events.length);
  }

  if (events.length === 0) {
    box.innerHTML = `<div class="est-row-sub">Nenhum compromisso agendado nos próximos ${calendarData.days} dias.</div>`;
    return;
  }

  // Agrupa por dia
  const groups = new Map();
  for (const ev of events) {
    const k = ev.date || "sem-data";
    if (!groups.has(k)) groups.set(k, { label: ev.dayLabel || k, isToday: ev.isToday, items: [] });
    groups.get(k).items.push(ev);
  }

  const html = [];
  for (const [, grp] of groups) {
    const rows = grp.items.map((ev) => {
      const href = ev.htmlLink || "https://calendar.google.com/calendar/u/0/r/week";
      const loc = ev.location ? ` <span class="cal-loc">• ${esc(ev.location)}</span>` : "";
      return `
        <a class="cal-ev-row" href="${esc(href)}" target="_blank" rel="noopener">
          <div class="cal-ev-left">
            <span class="cal-time">${esc(ev.time)}</span>
            <span class="cal-summary">${esc(ev.summary)}${loc}</span>
          </div>
          <span class="cal-tag">${esc(ev.calendar)}</span>
        </a>`;
    }).join("");
    html.push(`
      <div class="cal-day-group">
        <div class="cal-day-head ${grp.isToday ? "today" : ""}">${esc(grp.label)}</div>
        ${rows}
      </div>`);
  }
  box.innerHTML = html.join("");
}

/* =========================================================================
   PENDÊNCIAS & IDEIAS (SSOT 00_HQ/PENDENCIAS_E_IDEIAS.md)
   ========================================================================= */
async function loadPendencias() {
  const box = document.getElementById("pendenciasList");
  if (!isHttpOrigin() || !box) return;
  if (!diskSyncEnabled) {
    box.innerHTML = `<div class="est-row-sub">Modo Online PWA — sincronia direta com <code>PENDENCIAS_E_IDEIAS.md</code> ativa no PC local. Use o Checklist e Notas Rápidas abaixo (salvo neste aparelho).</div>`;
    return;
  }
  try {
    const resp = await fetch("/api/pendencias", { cache: "no-store" });
    if (!resp.ok) return;
    pendenciasData = await resp.json();
    renderPendencias();
  } catch (_) {}
}

function renderPendencias() {
  const box = document.getElementById("pendenciasList");
  if (!box || !pendenciasData) return;

  const counts = pendenciasData.pendingCounts || {};
  const setTxt = (id, n) => { const el = document.getElementById(id); if (el) el.textContent = n ? `(${n})` : ""; };
  setTxt("pendCountPrazos", counts.prazos);
  setTxt("pendCountImediatas", counts.imediatas);
  setTxt("pendCountAguardando", counts.aguardando);
  setTxt("pendCountIdeias", counts.ideias);

  // Barra compacta de Guias & HTMLs Ativos (SSOT do PENDENCIAS_E_IDEIAS.md)
  const guidesBar = document.getElementById("pendGuidesBar");
  const guides = pendenciasData.guides || [];
  if (guidesBar) {
    if (guides.length) {
      guidesBar.style.display = "flex";
      guidesBar.innerHTML =
        `<span class="pend-guides-label">📄 Guias Ativos:</span>` +
        guides.map((g) => `<a class="pend-guide-chip" href="${esc(g.url)}" target="_blank" rel="noopener" title="${esc(g.desc || g.title)}">↗ ${esc(g.title)}</a>`).join("");
    } else {
      guidesBar.style.display = "none";
      guidesBar.innerHTML = "";
    }
  }

  const doneN = pendenciasData.totalDone || 0;
  const archAllBtn = document.getElementById("btnArchiveDonePend");
  const doneSpan = document.getElementById("pendDoneCount");
  if (archAllBtn && doneSpan) {
    archAllBtn.style.display = doneN > 0 ? "inline-flex" : "none";
    doneSpan.textContent = String(doneN);
  }

  const groups = pendenciasData.groups || {};
  const items = activePendSection === "todas"
    ? [...(groups.prazos || []), ...(groups.imediatas || []), ...(groups.aguardando || []), ...(groups.ideias || [])]
    : (groups[activePendSection] || []);
  if (!items.length) {
    box.innerHTML = `<div class="est-row-sub">Nenhum item nesta seção. Use o campo abaixo para registrar algo!</div>`;
    return;
  }

  box.innerHTML = items.map((it) => {
    const sec = it.section || activePendSection;
    const htmlLinks = (it.links || []).map((lk) =>
      `<a class="pend-html-badge" href="${esc(lk.url)}" target="_blank" rel="noopener">📄 ${esc(lk.label)}</a>`
    ).join("");
    return `
    <div class="pend-item ${it.done ? "done" : ""}">
      <input type="checkbox" class="pend-check" data-pend-line="${it.line}" ${it.done ? "checked" : ""} />
      <div class="pend-body">
        <div class="pend-title-row">
          <span class="pend-title">${esc(it.title)}</span>
          ${htmlLinks}
        </div>
        ${it.detail ? `<div class="pend-detail">${esc(it.detail)}</div>` : ""}
      </div>
      <div class="pend-cat-btns" title="Classificar item">
        <button type="button" class="pend-cat-btn ${sec === "prazos" ? "active" : ""}" data-pend-move="prazos" data-pend-move-line="${it.line}" data-pend-current="${esc(sec)}" title="Mover para Prazos Reais">🚨</button>
        <button type="button" class="pend-cat-btn ${sec === "imediatas" ? "active" : ""}" data-pend-move="imediatas" data-pend-move-line="${it.line}" data-pend-current="${esc(sec)}" title="Marcar como Imediata / Prioridade">🔥</button>
        <button type="button" class="pend-cat-btn ${sec === "aguardando" ? "active" : ""}" data-pend-move="aguardando" data-pend-move-line="${it.line}" data-pend-current="${esc(sec)}" title="Marcar como Aguardando">⏳</button>
        <button type="button" class="pend-cat-btn ${sec === "ideias" ? "active" : ""}" data-pend-move="ideias" data-pend-move-line="${it.line}" data-pend-current="${esc(sec)}" title="Mover para Ideias no Freezer">💡</button>
        ${it.done ? `<button type="button" class="pend-cat-btn active" data-pend-archive="${it.line}" title="Arquivar item concluído no histórico">🗄️</button>` : ""}
      </div>
    </div>`;
  }).join("");
}

/* =========================================================================
   BOOTSTRAP & PWA SERVICE WORKER
   ========================================================================= */
async function bootstrap() {
  applyTheme(localStorage.getItem(KEYS.THEME) || "obsidian");
  applySidebarState(localStorage.getItem(KEYS.SIDEBAR) === "1");
  const synced = await syncStateFromServer();
  document.body.classList.toggle("mode-static", !synced);
  if (!linksData) {
    await initLinksData();
  }
  await initProjectsData();
  if (synced) {
    await fetchDevServices();
  }
  bindEvents();
  updateClock();
  setInterval(updateClock, 30000);
  if (synced) {
    setInterval(async () => { await fetchDevServices(); renderHub(); }, 20000);
  }
  renderHub();
  renderWorkout();
  renderTodos();
  if (synced) {
    loadEstagiosStatus();
    await loadLocalPluginScript();
  }
  loadCalendarUpcoming(7, false);
  loadPendencias();

  const initialHash = location.hash.replace("#", "");
  if (initialHash.startsWith("projeto/")) {
    openProjectView(initialHash.slice("projeto/".length));
  } else if (window.JeroLocalPlugin && window.JeroLocalPlugin.handleInitialHash && window.JeroLocalPlugin.handleInitialHash(initialHash)) {
    // rota tratada pelo plugin local
  } else if (["hub", "treino", "notas"].includes(initialHash)) {
    switchTab(initialHash);
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js")
      .then(() => {
        updateStorageStatusBadge(synced ? "Disco Local (JSON) + PWA ✓" : "PWA Offline Pronto ✓");
      })
      .catch(() => {});
  }
}

bootstrap();
