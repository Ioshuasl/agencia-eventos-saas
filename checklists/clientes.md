> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `clientes`

**Pasta:** `backend/src/modules/clientes/`  
**RFs:** RF001, RF001a–f, RF001b–d, RF001e (via TX-01)  
**Tabelas:** `clientes`, `clientes_pf`, `clientes_pj`, `clientes_pj_representantes` + FK `endereco_id`

---

### CLI-01 — CRUD cliente PF e PJ (interno)

**RFs:** RF001, RF001f | **Depende:** TX-01, USR-02

- [ ] `cliente_interface.ts` — union PF/PJ, classificação, endereço
- [ ] `cliente_model.ts`, `cliente_pf_model.ts`, `cliente_pj_model.ts`
- [ ] `create_cliente_schema.ts`, `update_cliente_schema.ts`
- [ ] `cliente_repository.ts`
- [ ] `cliente_service.ts` — criar `clientes` + especialização; unicidade CPF/CNPJ
- [ ] `cliente_controller.ts`
- [ ] `cliente_routes.ts` — `/api/clientes`
- [ ] testes CRUD PF e PJ

---

### CLI-02 — Representantes PJ

**RFs:** RF001 (representantes) | **Tabelas:** `clientes_pj_representantes` | **Depende:** CLI-01

- [ ] `cliente_representante_interface.ts`
- [ ] `cliente_representante_model.ts`
- [ ] `cliente_representante_schema.ts`
- [ ] `cliente_representante_repository.ts`
- [ ] `cliente_representante_service.ts` — principal, `user_id` opcional
- [ ] `cliente_representante_controller.ts`
- [ ] rotas aninhadas `/api/clientes/:clienteId/representantes`
- [ ] testes

---

### CLI-03 — Listagens e consultas

**RFs:** RF001, RNF007 | **Depende:** CLI-01

- [ ] `list_clientes_schema.ts` — filtros, paginação
- [ ] `cliente_service.ts` — listar, buscar por id, classificação
- [ ] endpoints GET com paginação
- [ ] testes listagem

---

### CLI-04 — Histórico consolidado do cliente

**RFs:** RF001a | **Depende:** CLI-01, ORC-01, EVT-01

- [ ] `cliente_historico_interface.ts`
- [ ] `cliente_historico_service.ts` — orçamentos, eventos, alterações cadastrais (read-only)
- [ ] `cliente_historico_controller.ts`
- [ ] `GET /api/clientes/:id/historico`

---

### CLI-05 — Auto-cadastro e convite (rotas públicas)

**RFs:** RF001b, RF001c, RF001d | **Depende:** TX-02, TX-04, CLI-01

- [ ] delegar a `autocadastro_service.ts` (TX-02) com DTOs cliente
- [ ] `convite_cliente_schema.ts`
- [ ] `convite_cliente_service.ts` — perfil sem `user_id` → criar conta
- [ ] rotas públicas + rota convite
- [ ] testes fluxo ativo/inativo inicial

---

### CLI-06 — Exportar API pública

- [ ] `clientes_public.ts` — `ClienteService`, tipos para `orcamentos` e TX-03
