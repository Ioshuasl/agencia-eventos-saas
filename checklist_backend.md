# Checklist Backend — Oppus

Índice unificado de entrega da API. Detalhe executável por módulo em [`checklists/`](./checklists/).

> **Fora do escopo:** pipeline/leads, multi-tenant.  
> **Futuro:** portais cliente/fornecedor → [`checklists/portais_futuro.md`](./checklists/portais_futuro.md).

**Última revisão:** 2026-05-17

---

## Camadas (ordem em toda fatia)

`enum` → `interface` → `model` → `schema` → `repository` → `service` → `controller` → `routes`

Ver papéis de cada arquivo em [`checklists/README.md`](./checklists/README.md).

**Schema do banco:** `sequelize.sync()` no `server.ts` (sem migrations; banco ainda vazio). Novas tabelas = novo `*_model.ts` + registro no `models/index.ts` + reiniciar API.

---

## Progresso por fase

| Fase | Descrição | Progresso |
|------|-----------|-----------|
| **0** | Kernel `shared/` + composition root | 1/5 |
| **1** | Identidade (`users`) + `enderecos` | 0/9 |
| **2** | Cadastro comercial (`clientes`, `orcamentos`) | 0/7 |
| **3** | Operação (`eventos`, `equipe`, `formularios`) | 0/18 |
| **4** | Satélites (`fornecedores`, `financeiro`, `checklist`, `notificacoes`) | 0/14 |
| **5** | Gestão (`relatorios`, `dashboard`, `configuracoes`) | 0/8 |
| **—** | Portais (futuro) | — |

---

## Mapa de módulos

| Módulo | Checklist | Status | Depende de |
|--------|-----------|--------|------------|
| Transversal / Fase 0 | [transversal.md](./checklists/transversal.md) | `[~]` 1/5 | — |
| `users` | [users.md](./checklists/users.md) | `[~]` 0/9 | TX-00 |
| `clientes` | [clientes.md](./checklists/clientes.md) | `[ ]` 0/6 | TX-01, USR-02 |
| `orcamentos` | [orcamentos.md](./checklists/orcamentos.md) | `[ ]` 0/5 | CLI-01, TX-03 |
| `eventos` | [eventos.md](./checklists/eventos.md) | `[ ]` 0/8 | ORC-04, TX-03 |
| `equipe` | [equipe.md](./checklists/equipe.md) | `[ ]` 0/10 | EVT-01, FRM-01, USR-02 |
| `formularios` | [formularios.md](./checklists/formularios.md) | `[ ]` 0/6 | — |
| `fornecedores` | [fornecedores.md](./checklists/fornecedores.md) | `[ ]` 0/5 | TX-01, EVT-01 |
| `financeiro` | [financeiro.md](./checklists/financeiro.md) | `[ ]` 0/8 | TX-03, EVT-04 |
| `checklist` | [mod_checklist.md](./checklists/mod_checklist.md) | `[ ]` 0/2 | EVT-01 |
| `notificacoes` | [notificacoes.md](./checklists/notificacoes.md) | `[ ]` 0/3 | EQU-06, FIN-03, CHK-01 |
| `relatorios` | [relatorios.md](./checklists/relatorios.md) | `[ ]` 0/3 | FRM-05, FIN-07 |
| Dashboard (API) | [dashboard.md](./checklists/dashboard.md) | `[ ]` 0/3 | EVT, FIN, EQU |
| Configurações | [configuracoes.md](./checklists/configuracoes.md) | `[ ]` 0/4 | TX-04, USR-02 |
| Portais (futuro) | [portais_futuro.md](./checklists/portais_futuro.md) | `[—]` | PRT |

---

## Cross-cutting (só em transversal)

| ID | Título | Link |
|----|--------|------|
| TX-00 | Fase 0 — kernel `shared/` | [transversal.md#tx-00](./checklists/transversal.md) |
| TX-01 | Tabela `enderecos` (compartilhada) | [transversal.md#tx-01](./checklists/transversal.md) |
| TX-02 | Auto-cadastro (RF070–072) | [transversal.md#tx-02](./checklists/transversal.md) |
| TX-03 | Aprovar orçamento → evento + receita (RF005) | [transversal.md#tx-03](./checklists/transversal.md) |
| TX-04 | `empresa_config` e flags de auto-cadastro | [transversal.md#tx-04](./checklists/transversal.md) |

---

## Ordem sugerida (caminho crítico)

```mermaid
flowchart LR
  TX0[TX-00 Kernel] --> USR[users auth ACL]
  TX0 --> TX1[TX-01 enderecos]
  USR --> CLI[clientes]
  TX1 --> CLI
  CLI --> ORC[orcamentos]
  ORC --> TX3[TX-03 aprovar]
  TX3 --> EVT[eventos]
  EVT --> EQU[equipe diarias ponto]
  FRM[formularios] --> EQU
  EVT --> FOR[fornecedores]
  TX3 --> FIN[financeiro]
  EVT --> CHK[checklist evento]
  EQU --> NTF[notificacoes]
  FIN --> DSH[dashboard]
  CFG[configuracoes] --> TX2[TX-02 autocadastro]
```

**Paralelizável após Fase 1:** `formularios` (templates), `configuracoes` (empresa_config), partes de `fornecedores` sem evento.

---

## Já existente no repositório

| Item | Local | Status |
|------|-------|--------|
| Models Sequelize ACL/users | `modules/users/models/` | `[~]` sem sync/repo/service |
| Interfaces ACL/users | `modules/users/interfaces/` | `[~]` |
| S3 / storage | `shared/integrations/storage/` | `[~]` |
| Config DB + S3 | `shared/config/` | `[~]` |
| Pastas de módulos | `modules/*/…/.gitkeep` | estrutura criada |
| Kernel TX-00 (middlewares, utils, sync) | `shared/`, `app.ts`, `server.ts` | `[x]` |
| `app.ts`, `server.ts`, `routes/index.ts` | `backend/src/` | `[~]` sem rotas de domínio |

---

## Referência RF → módulo

| Faixa RF | Módulo checklist |
|----------|------------------|
| RF051–054, RF054a–d | users |
| RF001, RF001a–f | clientes (+ TX-02) |
| RF002–005 | orcamentos (+ TX-03) |
| RF006–008, RF007a–c, RF008a | eventos |
| RF009–017, RF011a–g, RF058–061 | equipe |
| RF018–039 | formularios |
| RF040–043c | fornecedores |
| RF044–050, RF050a–d | financeiro |
| RF055–057 | mod_checklist |
| RF036–037 | relatorios |
| RF062–065 | dashboard |
| RF066–069, RF069a–b | configuracoes |
| RF070–072, RF072a–b | transversal (TX-02, TX-04) |
| RF073–082 | portais_futuro |
