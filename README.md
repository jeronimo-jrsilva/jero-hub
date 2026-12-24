# 🧭 Jero Hub — Cockpit Pessoal (PWA)

Hub central rápido, instalável como **PWA** no PC, celular e tablet, reunindo em um só lugar:

- **🧭 Hub Central:** Atalhos organizados por contexto (*Faculdade ADS Senac*, *Docência Senac*, *Dev & Portfólio*, *Rotina & Saúde*, *Em Casa*), busca instantânea (`Ctrl+K`) e editor de links direto na interface.
- **🏋️ Micro-Treino com Halteres (Fase 1):** Tracker completo (*Exercise Snacks*) com as 6 ilustrações didáticas, dicas de postura/respiração, marcação de rodada em 1 clique, mapa de consistência de 28 dias e acesso offline à cartilha ilustrada em PDF.
- **📝 Notas Rápidas & Checklist:** Bloco de anotações com auto-save e lista de pendências do dia.
- **💾 Backup Portável em JSON:** Exportação/importação completa (compatível com o `tracker.html` original e estruturada para migração ao backend **Django REST API** na Fase 2).

## 🚀 Rodar Localmente

```bash
python3 -m http.server 8080
# Acesse http://127.0.0.1:8080
```

## 🗺️ Roadmap

- **Fase 1 (Atual):** PWA estático offline-first no GitHub Pages (custo zero).
- **Fase 2 (Férias — Formação Django & APIs REST):** Backend Django + DRF com autenticação, sincronia em nuvem (PC ↔ Celular ↔ Tablet), webhook TeleVault e agenda do Google Calendar.
