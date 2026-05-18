# Checklist — Transversal / Fase 0

Itens que cruzam módulos ou formam o kernel antes dos domínios.

**Pasta principal:** `backend/src/shared/` + `backend/src/routes/index.ts`

---

### TX-00 — Fase 0: kernel compartilhado

**RFs:** RNF011, RNF020 | **Depende:** —

Infra sem regra de negócio de domínio.

- [x] `shared/middlewares/error_handler.ts` — handler global de erros Express
- [x] `shared/middlewares/authenticate_middleware.ts` — validar JWT, anexar `req.user`
- [x] `shared/middlewares/upload_middleware.ts` — multer (memória/disco)
- [x] `shared/utils/app_error.ts` — erros de domínio HTTP
- [x] `shared/utils/pagination.ts` — helper `page`/`limit`/`total`
- [x] `app.ts` — montar middlewares globais + `/api`
- [x] `server.ts` — importar models + `sequelize.sync()` + listen
- [x] `sequelize.sync()` — criar/atualizar tabelas a partir dos models (sem migrations; banco vazio)
- [x] aggregator global de models — importar `*/models/index.ts` de cada módulo antes do sync
- [x] `routes/index.ts` — composition root (importar `*_routes.ts` dos módulos)

**Já existe:** `shared/config/database.ts`, `shared/config/s3.ts`, `shared/integrations/storage/*`

---

### TX-01 — Endereços compartilhados (`enderecos`)

**RFs:** RF001e | **Tabelas:** `enderecos` | **Depende:** TX-00

Entidade reutilizada por clientes, fornecedores, membros e empresa. Pode ficar em `shared/database` + service exportado ou módulo fino; preferir **service exportado** consumido pelos módulos.

- [ ] `endereco_interface.ts`
- [ ] `endereco_model.ts`
- [ ] `create_endereco_schema.ts`, `update_endereco_schema.ts`
- [ ] `endereco_repository.ts`
- [ ] `endereco_service.ts` — CRUD, validação CEP/UF
- [ ] `endereco_controller.ts` (opcional se só uso interno via service)
- [ ] `endereco_routes.ts` (opcional; ou apenas via módulos consumidores)

---

### TX-02 — Auto-cadastro unificado (RF070–072)

**RFs:** RF070, RF071, RF072, RF072a, RF072b, RF001b–c, RF001d, RF040a–c, RF011e | **Depende:** TX-04, CLI-01, FOR-01, EQU-01, USR-02

Orquestra criação de perfil + `users` + `ativo` inicial. **Não duplicar** lógica nos módulos — services de domínio + `autocadastro_service.ts` transversal.

- [ ] `autocadastro_interface.ts` — DTOs por perfil (cliente PF/PJ, fornecedor, membro)
- [ ] `autocadastro_schema.ts` — validação por fluxo
- [ ] `autocadastro_service.ts` — transação: perfil + users + flags `empresa_config`
- [ ] `autocadastro_controller.ts`
- [ ] `autocadastro_routes.ts` — rotas públicas `/api/public/cadastro/...`
- [ ] `gestao_autocadastro_service.ts` — listar/aprovar/rejeitar (admin) RF072b
- [ ] `gestao_autocadastro_routes.ts` — rotas autenticadas admin

**Convite (sem user_id):** RF001d, RF040c — fatia em `convite_conta_service.ts` (users + módulo de perfil).

---

### TX-03 — Aprovar orçamento (RF004–005)

**RFs:** RF004, RF005, RF044, RF045 | **Depende:** ORC-03, EVT-01, FIN-01

Transação única: orçamento aprovado → evento + receita (+ parcelas opcionais).

- [ ] `aprovar_orcamento_interface.ts`
- [ ] `aprovar_orcamento_schema.ts` — parcelamento opcional
- [ ] `aprovar_orcamento_service.ts` — chama `EventosService`, `FinanceiroService`, `OrcamentoRepository`
- [ ] `aprovar_orcamento_controller.ts`
- [ ] registrar rota em `orcamento_routes.ts` — `POST /api/orcamentos/:id/aprovar`

> Models/repositories de orçamento, evento e receita nas fatias dos respectivos módulos.

---

### TX-04 — `empresa_config` (flags de sistema)

**RFs:** RF072a, RF069a, RF069b | **Tabelas:** `empresa_config` | **Depende:** TX-00

Base para auto-cadastro e portais futuros. Implementação detalhada em [configuracoes.md](./configuracoes.md) (CFG-02); esta fatia é pré-requisito mínimo.

- [ ] `empresa_config_interface.ts`
- [ ] `empresa_config_model.ts`
- [ ] `empresa_config_repository.ts`
- [ ] `empresa_config_service.ts` — leitura de flags (`autocadastro_*_ativo`, portais)
- [ ] consumo por TX-02 e CFG-02 (sem rotas públicas até CFG)
