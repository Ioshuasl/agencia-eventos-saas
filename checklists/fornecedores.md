> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `fornecedores`

**Pasta:** `backend/src/modules/fornecedores/`  
**RFs:** RF040–RF043c  
**Tabelas:** `fornecedores`, `fornecedor_contatos`, `fornecedor_avaliacoes` (+ `evento_fornecedores` em eventos)

---

### FOR-01 — CRUD fornecedor

**RFs:** RF040 | **Depende:** TX-01, USR-02

- [ ] `fornecedor_interface.ts`
- [ ] `fornecedor_model.ts`
- [ ] `create_fornecedor_schema.ts`, `update_fornecedor_schema.ts`
- [ ] `fornecedor_repository.ts`
- [ ] `fornecedor_service.ts` — endereço, unicidade CNPJ
- [ ] `fornecedor_controller.ts`
- [ ] `fornecedor_routes.ts` — `/api/fornecedores`
- [ ] testes

---

### FOR-02 — Contatos e representantes

**RFs:** RF043a | **Tabelas:** `fornecedor_contatos` | **Depende:** FOR-01

- [ ] `fornecedor_contato_interface.ts`
- [ ] `fornecedor_contato_model.ts`
- [ ] `fornecedor_contato_schema.ts`
- [ ] `fornecedor_contato_repository.ts`
- [ ] `fornecedor_contato_service.ts`
- [ ] `fornecedor_contato_controller.ts`
- [ ] rotas `/api/fornecedores/:id/contatos`

---

### FOR-03 — Auto-cadastro e convite

**RFs:** RF040a–c | **Depende:** TX-02, FOR-01

- [ ] DTOs em autocadastro (TX-02)
- [ ] `convite_fornecedor_service.ts`
- [ ] rotas públicas + convite
- [ ] testes

---

### FOR-04 — Avaliações e histórico

**RFs:** RF043b, RF043c | **Tabelas:** `fornecedor_avaliacoes` | **Depende:** FOR-01, EVT-06

- [ ] `fornecedor_avaliacao_interface.ts`
- [ ] `fornecedor_avaliacao_model.ts`
- [ ] `fornecedor_avaliacao_schema.ts`
- [ ] `fornecedor_avaliacao_repository.ts`
- [ ] `fornecedor_avaliacao_service.ts` — nota média, quantidade projetos
- [ ] `fornecedor_avaliacao_controller.ts`
- [ ] rotas avaliação + `GET /api/fornecedores/:id/historico`

---

### FOR-05 — Exportar API pública

- [ ] `fornecedores_public.ts` — `FornecedorService`
