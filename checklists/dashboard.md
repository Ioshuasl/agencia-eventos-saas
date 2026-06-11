> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Dashboard (API agregada)

**Pasta sugerida:** `backend/src/modules/dashboard/` *(criar módulo)* ou endpoints em `relatorios` até separar  
**RFs:** RF062–RF065, RNF007 (paginação em listagens relacionadas)

> Consumidor: frontend admin. Agrega dados de `eventos`, `equipe`, `financeiro`, `formularios`.

---

### DSH-01 — Resumo operacional

**RFs:** RF062 (parcial), UI dashboard eventos ativos | **Depende:** EVT-01, EQU-05

- [ ] `dashboard_interface.ts`
- [ ] `dashboard_operacional_service.ts` — eventos ativos; status equipes (completo/pendente/inconsistente)
- [ ] `dashboard_controller.ts`
- [ ] `dashboard_routes.ts` — `GET /api/dashboard/operacional`

---

### DSH-02 — Resumo financeiro e KPIs

**RFs:** RF062, RF063, RF065 | **Depende:** FIN-07

- [ ] `dashboard_financeiro_service.ts` — saldo, pendências, volume eventos/mês
- [ ] `GET /api/dashboard/financeiro`
- [ ] `GET /api/dashboard/kpis`

---

### DSH-03 — Widgets personalizáveis

**RFs:** RF064 | **Tabelas:** `dashboard_widgets_usuario` | **Depende:** USR-02

- [ ] `dashboard_widget_interface.ts`
- [ ] `dashboard_widget_model.ts`
- [ ] `dashboard_widget_schema.ts`
- [ ] `dashboard_widget_repository.ts`
- [ ] `dashboard_widget_service.ts` — posição e visibilidade por usuário
- [ ] `dashboard_widget_controller.ts`
- [ ] `GET|PUT /api/dashboard/widgets`
