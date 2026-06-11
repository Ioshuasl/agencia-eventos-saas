> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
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
- [x] `shared/database/register_models.ts` — aggregator global antes do sync
- [x] `shared/types/auth_types.ts` + `express.d.ts` — tipos JWT e `req.user`
- [x] `shared/middlewares/authorize_middleware.ts` — ACL por permission (adiantado)
- [x] `GET /api` e `GET /api/health` em `app.ts`
- [x] `scripts/db_test.ts` — utilitário teste conexão PostgreSQL

**Já existe:** `shared/config/database.ts`, `shared/config/s3.ts`, `shared/integrations/storage/*`

---

### TX-01 — Endereços compartilhados (`enderecos`)

**RFs:** RF001e | **Tabelas:** `enderecos` | **Depende:** TX-00

Módulo `backend/src/modules/enderecos/`.

- [x] `endereco_interface.ts`
- [x] `endereco_model.ts`
- [x] `create_endereco_schema.ts`, `update_endereco_schema.ts` (`endereco_schema.ts`)
- [x] `endereco_repository.ts`
- [x] `endereco_service.ts` — CRUD, validação CEP/UF
- [x] `endereco_controller.ts`
- [x] `endereco_routes.ts` → `/api/enderecos`
- [x] `enderecos_public.ts` — export para outros módulos

---

### TX-02 — Auto-cadastro unificado (RF070–072)

**RFs:** RF070, RF071, RF072, RF072a, RF072b, RF001b–c, RF001d, RF040a–c, RF011e | **Depende:** TX-04 ✅, CLI-01, FOR-01, EQU-01, USR-02

> ⏸ Bloqueado — aguarda Fase 1–2.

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

> ⏸ Bloqueado — aguarda Fase 2–4.

Transação única: orçamento aprovado → evento + receita (+ parcelas opcionais).

- [ ] `aprovar_orcamento_interface.ts`
- [ ] `aprovar_orcamento_schema.ts` — parcelamento opcional
- [ ] `aprovar_orcamento_service.ts` — chama `EventosService`, `FinanceiroService`, `OrcamentoRepository`
- [ ] `aprovar_orcamento_controller.ts`
- [ ] registrar rota em `orcamento_routes.ts` — `POST /api/orcamentos/:id/aprovar`

> Models/repositories de orçamento, evento e receita nas fatias dos respectivos módulos.

---

### TX-04 — `empresa_config` (flags de sistema)

**RFs:** RF072a, RF069a, RF069b | **Tabelas:** `empresa_config` | **Depende:** TX-00, TX-01

Módulo `backend/src/modules/configuracoes/`. Rotas HTTP em CFG-02 (Fase 5).

- [x] `empresa_config_interface.ts`
- [x] `empresa_config_model.ts`
- [x] `empresa_config_repository.ts`
- [x] `empresa_config_service.ts` — leitura de flags, `ensureDefault()` no bootstrap
- [x] `configuracoes_public.ts` — export para TX-02 e CFG-02
- [x] consumo preparado para TX-02 (`resolveAutocadastroAtivo`)
