> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `relatorios`

**Pasta:** `backend/src/modules/relatorios/`  
**RFs:** RF036, RF037

---

### REL-01 — Exportação CSV/Excel

**RFs:** RF036 | **Depende:** FRM-06, FIN-06, EVT-01

- [ ] `exportacao_interface.ts`
- [ ] `exportacao_schema.ts` — filtros (evento, membro, período, tipo formulário)
- [ ] `exportacao_service.ts` — montar dataset; gerar CSV
- [ ] `exportacao_controller.ts`
- [ ] `exportacao_routes.ts` — `GET /api/relatorios/export`
- [ ] testes

---

### REL-02 — Relatórios filtrados (dados)

**RFs:** RF037 | **Depende:** REL-01

- [ ] `relatorio_interface.ts`
- [ ] `relatorio_query_service.ts` — agregações por domínio
- [ ] `relatorio_controller.ts`
- [ ] `relatorio_routes.ts` — `GET /api/relatorios`
- [ ] testes

---

### REL-03 — Exportação PDF

**RFs:** RF036 (PDF) | **Depende:** REL-02, `shared/integrations/pdf`

- [ ] `pdf_relatorio_interface.ts`
- [ ] `pdf_relatorio_service.ts` — puppeteer
- [ ] `pdf_relatorio_controller.ts`
- [ ] `POST /api/relatorios/pdf`
- [ ] testes geração PDF
