> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `orcamentos`

**Pasta:** `backend/src/modules/orcamentos/`  
**RFs:** RF002–RF005  
**Tabelas:** `orcamentos`, `orcamento_itens` (+ FK `cliente_id`)

---

### ORC-01 — CRUD orçamento e itens

**RFs:** RF002 | **Depende:** CLI-01, USR-02

- [ ] `orcamento_interface.ts`, `orcamento_item_interface.ts`
- [ ] `orcamento_model.ts`, `orcamento_item_model.ts`
- [ ] `create_orcamento_schema.ts`, `update_orcamento_schema.ts`, `orcamento_item_schema.ts`
- [ ] `orcamento_repository.ts`, `orcamento_item_repository.ts`
- [ ] `orcamento_service.ts` — total, vínculo cliente PF/PJ via `cliente_id`
- [ ] `orcamento_controller.ts`
- [ ] `orcamento_routes.ts` — `/api/orcamentos` + itens aninhados
- [ ] testes

---

### ORC-02 — Versionamento de orçamento

**RFs:** RF003 | **Depende:** ORC-01

- [ ] `orcamento_versao_interface.ts` — versão, histórico
- [ ] campos/tabela de versão conforme `modelagem_db.md`
- [ ] `versionar_orcamento_schema.ts`
- [ ] `orcamento_service.ts` — criar nova versão, imutabilidade da aprovada
- [ ] `POST /api/orcamentos/:id/versionar`
- [ ] testes

---

### ORC-03 — Listagem, filtros e detalhe

**RFs:** RF002, RNF007 | **Depende:** ORC-01

- [ ] `list_orcamentos_schema.ts`
- [ ] queries paginadas no repository
- [ ] GET list + GET by id
- [ ] testes

---

### ORC-04 — Aprovação de orçamento

**RFs:** RF004, RF005 | **Depende:** ORC-03, TX-03, EVT-01, FIN-01

- [ ] rota `POST /api/orcamentos/:id/aprovar` em `orcamento_routes.ts`
- [ ] delegar regra a `aprovar_orcamento_service.ts` (TX-03)
- [ ] `authorize('orcamentos:aprovar')`
- [ ] testes integração: orçamento → evento + receita

---

### ORC-05 — Exportar API pública

- [ ] `orcamentos_public.ts` — `OrcamentoService`, `AprovarOrcamentoService` (se exposto)
