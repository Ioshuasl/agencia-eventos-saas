> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Configurações da empresa

**Pasta sugerida:** `backend/src/modules/configuracoes/` *(criar módulo)*  
**RFs:** RF066–RF069, RF069a–b, RF072a  
**Tabelas:** `empresa_config`, `integracao_config`

> Flags mínimas de auto-cadastro também em [transversal.md](./transversal.md) (TX-04).

---

### CFG-01 — Dados da empresa e identidade visual

**RFs:** RF066, RF067 | **Depende:** TX-01, TX-00

- [ ] `empresa_interface.ts`
- [ ] `empresa_model.ts` — razão social, CNPJ, contatos, logo, cores
- [ ] `empresa_schema.ts`
- [ ] `empresa_repository.ts`
- [ ] `empresa_service.ts`
- [ ] `empresa_controller.ts`
- [ ] `configuracoes_routes.ts` — `/api/configuracoes/empresa`
- [ ] upload logo → S3 (storage)

---

### CFG-02 — Regras de auto-cadastro e portais

**RFs:** RF069a, RF069b, RF072a | **Depende:** TX-04 ✅

- [x] `empresa_config_interface.ts` — flags `autocadastro_*_ativo`, portais (TX-04)
- [x] `empresa_config_service.ts` — leitura de flags (TX-04)
- [ ] `empresa_config_schema.ts`
- [ ] `empresa_config_controller.ts`
- [ ] `PUT /api/configuracoes/autocadastro`
- [ ] `PUT /api/configuracoes/portais`

---

### CFG-03 — Integrações configuráveis

**RFs:** RF068 | **Tabelas:** `integracao_config` | **Depende:** CFG-01

- [ ] `integracao_config_interface.ts`
- [ ] `integracao_config_model.ts`
- [ ] `integracao_config_schema.ts`
- [ ] `integracao_config_repository.ts`
- [ ] `integracao_config_service.ts` — WhatsApp/Evolution, bancos, OpenAI; ativar/desativar
- [ ] `integracao_config_controller.ts`
- [ ] `integracao_config_routes.ts`
- [ ] **Não** expor credenciais S3 (infra deploy)

---

### CFG-04 — Painel de segurança e regras automatizadas

**RFs:** RF069 | **Depende:** CFG-01, USR-06

- [ ] `seguranca_interface.ts`
- [ ] `seguranca_service.ts` — regras comportamento; leitura logs
- [ ] `seguranca_controller.ts`
- [ ] `GET /api/configuracoes/seguranca`
