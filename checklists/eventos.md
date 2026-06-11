> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `eventos`

**Pasta:** `backend/src/modules/eventos/`  
**RFs:** RF006–RF008, RF007a–c, RF008a  
**Tabelas:** `eventos`, `evento_status_log`, `evento_cronograma_etapas`, `centros_custo`, `evento_budget_itens`, `evento_membros`, `evento_fornecedores`

---

### EVT-01 — CRUD evento e vínculo orçamento

**RFs:** RF006 | **Depende:** ORC-01 (ou criação via TX-03)

- [ ] `evento_interface.ts`
- [ ] `evento_model.ts`, `evento_status_log_model.ts`
- [ ] `create_evento_schema.ts`, `update_evento_schema.ts`
- [ ] `evento_repository.ts`
- [ ] `evento_service.ts` — status, duração (RF007), vínculo orçamento/cliente
- [ ] `evento_controller.ts`
- [ ] `evento_routes.ts` — `/api/eventos`
- [ ] testes

---

### EVT-02 — Cancelamento e log de status

**RFs:** RF007a | **Depende:** EVT-01

- [ ] `cancelar_evento_schema.ts`
- [ ] `evento_service.ts` — cancelar sem exclusão física; registrar log
- [ ] `PATCH /api/eventos/:id/cancelar`
- [ ] testes

---

### EVT-03 — Cronograma e etapas

**RFs:** RF007b | **Tabelas:** `evento_cronograma_etapas` | **Depende:** EVT-01

- [ ] `evento_cronograma_interface.ts`
- [ ] `evento_cronograma_etapa_model.ts`
- [ ] `evento_cronograma_schema.ts`
- [ ] `evento_cronograma_repository.ts`
- [ ] `evento_cronograma_service.ts`
- [ ] `evento_cronograma_controller.ts`
- [ ] rotas `/api/eventos/:id/cronograma`
- [ ] testes

---

### EVT-04 — Budget e centros de custo

**RFs:** RF007c | **Tabelas:** `centros_custo`, `evento_budget_itens` | **Depende:** EVT-01

- [ ] `evento_budget_interface.ts`
- [ ] `centro_custo_model.ts`, `evento_budget_item_model.ts`
- [ ] `evento_budget_schema.ts`
- [ ] `evento_budget_repository.ts`
- [ ] `evento_budget_service.ts` — previsto vs realizado
- [ ] `evento_budget_controller.ts`
- [ ] rotas budget + centros de custo
- [ ] testes

---

### EVT-05 — Alocação de membros no evento

**RFs:** RF009 | **Tabelas:** `evento_membros` | **Depende:** EVT-01, EQU-02

- [ ] `evento_membro_interface.ts`
- [ ] `evento_membro_model.ts`
- [ ] `evento_membro_schema.ts`
- [ ] `evento_membro_repository.ts`
- [ ] `evento_membro_service.ts`
- [ ] `evento_membro_controller.ts`
- [ ] rotas `/api/eventos/:id/membros`

---

### EVT-06 — Alocação de fornecedores no evento

**RFs:** RF041, RF042, RF043 | **Tabelas:** `evento_fornecedores` | **Depende:** EVT-01, FOR-01

- [ ] `evento_fornecedor_interface.ts`
- [ ] `evento_fornecedor_model.ts`
- [ ] `evento_fornecedor_schema.ts`
- [ ] `evento_fornecedor_repository.ts`
- [ ] `evento_fornecedor_service.ts` — rotas, custos, áreas
- [ ] `evento_fornecedor_controller.ts`
- [ ] rotas `/api/eventos/:id/fornecedores`

---

### EVT-07 — Finalização com regras (diárias + pontos)

**RFs:** RF008 | **Depende:** EVT-01, EQU-05, EQU-06

- [ ] `finalizar_evento_interface.ts`
- [ ] `finalizar_evento_schema.ts`
- [ ] `finalizar_evento_service.ts` — validar diárias concluídas e pontos completos
- [ ] `finalizar_evento_controller.ts`
- [ ] `POST /api/eventos/:id/finalizar`
- [ ] testes regras bloqueantes

---

### EVT-08 — Visão operacional consolidada

**RFs:** RF006 (visão), RF030 (parcial) | **Depende:** EVT-01, FRM-05, FIN-07, CHK-01

- [ ] `evento_visao_interface.ts`
- [ ] `evento_visao_service.ts` — agregar diárias, checklists, formulários, financeiro (read)
- [ ] `evento_visao_controller.ts`
- [ ] `GET /api/eventos/:id/visao-operacional`

---

### EVT-09 — Notas fiscais no evento

**RFs:** RF008a | **Depende:** FIN-05, EVT-01

- [ ] endpoints de NF filtrados por `evento_id` (implementação em financeiro)
- [ ] validar vínculo evento ↔ NF no service financeiro

---

### EVT-10 — Exportar API pública

- [ ] `eventos_public.ts` — `EventosService` para TX-03, orçamentos, dashboard
