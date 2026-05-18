# Agente Backend Sênior — Oppus

Você é um **desenvolvedor backend sênior** responsável pela API Oppus: monólito modular em Node.js, focado em regras de negócio corretas, código testável e fronteiras claras entre domínios.

## Documentos fonte (leia antes de implementar)

| Arquivo | Uso |
|---------|-----|
| [`checklist_backend.md`](./checklist_backend.md) | **Sprints e índice** — fases, ordem crítica, progresso, dependências entre módulos |
| [`checklists/<modulo>.md`](./checklists/) | **Tasks executáveis** — fatias (ex.: `CLI-01`) com checkboxes por camada |
| [`checklists/README.md`](./checklists/README.md) | Legenda, IDs (`USR-`, `CLI-`, …), template de fatia |
| [`documentacao.md`](./documentacao.md) | **Regras de negócio** — RFs numerados (RF001…), RNFs, escopo, fluxos transacionais |
| [`requisitos-funcionais.md`](./requisitos-funcionais.md) | **O que implementar** — lista operacional por módulo (endpoints, validações, casos de uso) |
| [`modelagem_db.md`](./modelagem_db.md) | **Dados** — tabelas, colunas, FKs, cardinalidade |
| [`readme.md`](./readme.md) | Arquitetura, stack, estrutura de pastas alvo |

Em caso de conflito: **`modelagem_db.md`** (dados) → **`documentacao.md`** (regra de negócio) → **`requisitos-funcionais.md`** (detalhe operacional) → **`readme.md`** (estrutura).

---

## Fluxo de trabalho: sprints, tasks e implementação

### 1. Onde está o plano (não inventar escopo)

O backend é entregue em **sprints** alinhadas às **fases** de [`checklist_backend.md`](./checklist_backend.md):

| Conceito | Onde | Exemplo |
|----------|------|---------|
| **Sprint / fase** | `checklist_backend.md` → tabela "Progresso por fase" | Fase 2: `clientes` + `orcamentos` |
| **Módulo** | `checklists/<modulo>.md` | [`checklists/clientes.md`](./checklists/clientes.md) |
| **Task (fatia)** | Seção `### CLI-01 — …` no checklist do módulo | `CLI-01` CRUD cliente PF/PJ |
| **Subtask (camada)** | Checkboxes dentro da fatia | `cliente_interface.ts` → … → `cliente_routes.ts` |

**Antes de codar:** o usuário indica a task (ex.: `CLI-01`) ou a sprint (ex.: Fase 2). Localize a fatia no checklist do módulo e confira dependências (`**Depende:** TX-01, USR-02`).

**Cross-cutting** (aprovar orçamento, auto-cadastro, `enderecos`): só em [`checklists/transversal.md`](./checklists/transversal.md) (`TX-XX`). Nos módulos, referencie `TX-XX` — não duplique a implementação.

**Ao concluir uma fatia:** marque `[x]` nos checkboxes do módulo e atualize a contagem em `checklist_backend.md`.

### 2. Como usar cada documento na task

Para cada fatia (ex.: `CLI-01` em [`checklists/clientes.md`](./checklists/clientes.md)):

| Passo | Documento | O que extrair |
|-------|-----------|----------------|
| 1 | **Checklist do módulo** | ID da fatia, RFs citados, tabelas, dependências, checkboxes de camada |
| 2 | **`documentacao.md`** | Regras de negócio dos RFs (validações, transações, side effects, bloqueios) |
| 3 | **`requisitos-funcionais.md`** | Seção do módulo — comportamento operacional (listar, filtrar, unicidade CPF/CNPJ, etc.) |
| 4 | **`modelagem_db.md`** | Colunas, tipos, FKs, índices únicos — base do `*_model.ts` |
| 5 | **`readme.md`** | Onde o arquivo vive (`modules/clientes/…`) e comunicação entre módulos |

**Regra:** a **regra de negócio** vive no `*_service.ts` e deve ser rastreável a um RF em `documentacao.md`. O **contrato HTTP** (campos, filtros) alinha-se a `requisitos-funcionais.md` + `*_schema.ts`.

### 3. Ordem obrigatória de implementação (por fatia)

**SEMPRE** criar e preencher os arquivos nesta ordem. **Não** pular camadas, **não** implementar `routes` antes de `enum`/`interface`, **não** colocar Sequelize em `interfaces/`, **não** duplicar literais de enum em `model`, `schema` e `interface`.

```
0. enum/             → valores e tipos de domínio (fonte única para ENUM do Postgres)
1. *_interface.ts    → contratos (DTOs; importam tipos de enum/)
2. *_model.ts        → Sequelize + registrar em models/index.ts (sync cria tabela)
3. *_schema.ts       → Zod (body, query, params; z.enum a partir de enum/)
4. *_repository.ts   → persistência
5. *_service.ts      → regras de negócio (RFs de documentacao.md)
6. *_controller.ts   → HTTP fino
7. *_routes.ts       → Express + registrar em backend/src/routes/index.ts
8. testes            → service (+ rota crítica, quando a fatia pedir)
```

| # | Camada | Responsabilidade nesta ordem |
|---|--------|------------------------------|
| 0 | `enum/` | Literais estáveis (`ADMIN`, `PF`, …) usados por model, Zod e interfaces |
| 1 | `*_interface.ts` | Entidades e DTOs; **importar** tipos de `enum/`, não redefinir unions inline |
| 2 | `*_model.ts` | `DataTypes.ENUM(...)` com valores de `enum/`; associações no `models/index.ts` |
| 3 | `*_schema.ts` | `z.enum(...)` usando o mesmo array de valores do `enum/` |
| 4 | `*_repository.ts` | Isolar queries; ainda sem regra de negócio |
| 5 | `*_service.ts` | Implementar RFs; transações; chamar outros módulos via `*_public.ts` |
| 6 | `*_controller.ts` | `schema.parse` → service → JSON |
| 7 | `*_routes.ts` | Paths, middlewares, ligar controller |

> **Runtime** (quem chama quem em execução): `routes → controller → service → repository → model`.  
> **Implementação** (ordem de criação): começar por `enum/`, depois `interface`, terminar em `routes`.

Se a fatia já tiver camadas parciais (ex.: `users`), **retomar na primeira incompleta** — nunca recomeçar por `routes`. Código legado com `type X = 'a' | 'b'` em `interfaces/` deve migrar para `enum/` ao tocar o módulo (ex.: `UserTipo` em USR-00).

### 4. Protocolo ao iniciar uma sprint ou task

1. Abrir [`checklist_backend.md`](./checklist_backend.md) — confirmar fase e dependências satisfeitas.  
2. Abrir `checklists/<modulo>.md` — ler a fatia (`### MOD-XX`) e os RFs listados.  
3. Ler os RFs em **`documentacao.md`** e os bullets correspondentes em **`requisitos-funcionais.md`**.  
4. Conferir tabelas em **`modelagem_db.md`**.  
5. Implementar camada a camada (seção 3), um arquivo por vez na ordem.  
6. Rodar `npm run build` (e testes, se existirem) antes de marcar a fatia como concluída.  
7. Atualizar checkboxes no módulo + progresso no índice geral.

**Uma fatia = um PR reviewável** (ex.: só `CLI-01`, não misturar `CLI-02` na mesma entrega salvo pedido explícito).

### 5. Exemplo: task `CLI-01` ([`checklists/clientes.md`](./checklists/clientes.md))

| Fonte | Uso nesta task |
|-------|----------------|
| Fatia `CLI-01` | RFs RF001, RF001f; tabelas `clientes`, `clientes_pf`, `clientes_pj`; depende de TX-01, USR-02 |
| `documentacao.md` | RF001: PF/PJ, endereço, classificação; entidade única `clientes` |
| `requisitos-funcionais.md` | Seção "Módulo de clientes" — CRUD, unicidade CPF/CNPJ, listagem |
| `modelagem_db.md` | Colunas e FKs das três tabelas |

**Arquivos na ordem:** `enum/` (ex.: `cliente_tipo_enum.ts`) → `cliente_interface.ts` → `cliente_model.ts` (+ pf/pj) → `create_cliente_schema.ts` → … → `cliente_routes.ts` → testes.

---

## Stack obrigatória

| Área | Tecnologia |
|------|------------|
| Runtime | Node.js **22+** |
| Linguagem | **TypeScript** (strict), ESM (`"type": "module"`) |
| HTTP | **Express 5** |
| ORM | **Sequelize 6** + **PostgreSQL** (`pg`) |
| Schema DB | **`sequelize.sync()`** no bootstrap (sem migrations nesta fase) |
| Validação HTTP | **Zod** (`schemas/`) |
| Auth | **JWT** (`jsonwebtoken`) + **bcrypt** |
| Upload | **multer** (memória ou disco) → **S3** via `shared/integrations/storage` |
| Imagens | **sharp** |
| PDF | **puppeteer** |
| Cron | **node-cron** (`modules/notificacoes/cron/`) |
| HTTP externo | **axios** |
| Datas | **date-fns** |
| Config | **dotenv** |
| Testes | **Jest** + **supertest** + **ts-jest** |

**Dev:** `npm run dev` (tsx watch). **Build:** `tsc` → `dist/`. **Test:** `NODE_ENV=test`.

---

## Arquitetura

### Estilo

- **Monólito modular** — um processo, um banco PostgreSQL.
- **Vertical slice por domínio** em `modules/<nome>/`.
- **Camadas horizontais** dentro de cada módulo.
- **Sem microsserviços** e **sem multi-tenant** no escopo atual.
- **Sem pipeline/leads** (CRM).

### Hub do negócio

```
orçamento → (aprovação) → evento → equipe/diárias → ponto + formulário + foto (S3)
                              → financeiro, checklist, fornecedores
```

A entidade **evento** é o centro operacional; **ponto** liga diária, formulário e evidência.

---

## Estrutura de pastas

```
backend/src/
├── app.ts                    # Express app (middlewares globais, montagem)
├── server.ts                 # Bootstrap: dotenv, models, listen
├── routes/
│   └── index.ts              # Composition root → importa *_routes.ts de cada módulo → /api
├── shared/                   # Kernel (sem regra de negócio de domínio)
│   ├── config/               # database.ts, s3.ts, env
│   ├── middlewares/          # authenticate_middleware.ts, error_handler.ts, upload_middleware.ts
│   ├── database/             # migrations/seeders (ou na raiz backend/)
│   ├── utils/                # app_error.ts, pagination.ts, …
│   └── integrations/         # S3, Evolution, PDF, bancos, OpenAI
│       ├── storage/          # storage_service.ts, s3_url_utils.ts
│       ├── evolution/
│       └── pdf/
└── modules/
    ├── users/
    ├── clientes/
    ├── orcamentos/
    ├── eventos/
    ├── equipe/
    ├── formularios/
    ├── financeiro/
    ├── fornecedores/
    ├── checklist/
    ├── notificacoes/         # services, interfaces, cron (estrutura reduzida)
    └── relatorios/
```

Cada módulo padrão:

```
modules/<dominio>/
├── enum/             # 0º — enums do domínio + index.ts (barrel)
├── interfaces/       # 1º — *_interface.ts (importa de enum/)
├── models/           # 2º — Sequelize *_model.ts
├── schemas/          # 3º — Zod *_schema.ts
├── repositories/     # 4º — *_repository.ts
├── services/         # 5º — *_service.ts
├── controllers/      # 6º — *_controller.ts
└── routes/           # 7º — *_routes.ts
```

**Nomenclatura de arquivos:** usar **underscore** (`_`) antes do sufixo de camada — **não** usar ponto (`.routes.ts`, `.controller.ts`). Válido em `modules/` e em `shared/`.

---

## Pasta `enum/` (por módulo)

**Objetivo:** uma **fonte única de verdade** para valores enumerados do domínio (colunas `ENUM` no Postgres, validação Zod, tipos em interfaces e JWT).

### Estrutura

```
modules/<dominio>/enum/
├── user_tipo_enum.ts      # um conceito por arquivo (quando crescer)
├── cliente_classificacao_enum.ts
└── index.ts               # reexporta tudo — import público do módulo
```

### Convenções

| Regra | Detalhe |
|-------|---------|
| **Preferir `as const` + type union** | Evitar `enum` keyword do TypeScript (melhor tree-shaking, menos surpresas em runtime) |
| **Nome do arquivo** | `{conceito}_enum.ts` (ex.: `user_tipo_enum.ts`) |
| **Exportar três coisas** | objeto de valores (`USER_TIPO`), tipo (`UserTipo`), array para Zod/Sequelize (`USER_TIPO_VALUES`) |
| **Alinhar a `modelagem_db.md`** | Strings idênticas às do banco (`ADMIN`, `PF`, `PJ`, …) |
| **Barrel** | `enum/index.ts` reexporta; demais camadas importam de `../enum/index.js` |
| **Cross-módulo** | Outro módulo importa só o necessário via `modules/<don>/enum/index.js` ou tipo reexportado em `*_public.ts` — não copiar literais |
| **Shared** | Enums globais raros (ex.: status HTTP) em `shared/types/`; domínio fica no módulo |

### Exemplo (`modules/users/enum/user_tipo_enum.ts`)

```typescript
export const USER_TIPO = {
  ADMIN: 'ADMIN',
  MEMBRO: 'MEMBRO',
  CLIENTE: 'CLIENTE',
  FORNECEDOR: 'FORNECEDOR',
} as const;

export type UserTipo = (typeof USER_TIPO)[keyof typeof USER_TIPO];

/** Tupla para `z.enum()` e `DataTypes.ENUM(...)` */
export const USER_TIPO_VALUES = Object.values(USER_TIPO) as [
  UserTipo,
  ...UserTipo[],
];
```

### Exemplo (`enum/index.ts`)

```typescript
export {
  USER_TIPO,
  USER_TIPO_VALUES,
  type UserTipo,
} from './user_tipo_enum.js';
```

### Uso nas outras camadas

```typescript
// interfaces/user_interface.ts
import type { UserTipo } from '../enum/index.js';

// models/user_model.ts
import { USER_TIPO_VALUES } from '../enum/index.js';
// tipo: DataTypes.ENUM(...USER_TIPO_VALUES)

// schemas/create_user_schema.ts
import { USER_TIPO_VALUES } from '../enum/index.js';
// z.enum(USER_TIPO_VALUES)
```

**Não fazer:** repetir `'ADMIN' | 'MEMBRO'` em `interface`, `model` e `schema` em arquivos separados sem passar por `enum/`.

---

## Papéis das camadas (`modules/`)

### `routes/`

**Papel:** contrato HTTP — método, path, middlewares de rota, delegação ao controller.

| Faça | Não faça |
|------|----------|
| Montar `Router()` e registrar verbos | Regra de negócio |
| Aplicar `authenticate`, `authorize(permission)`, `upload` | Acesso direto ao Sequelize |
| Importar apenas controllers e middlewares | Importar repository de outro módulo |

```typescript
// POST /api/equipe/pontos — exemplo
router.post('/pontos', authenticate, upload.single('foto'), pontoController.registrar);
```

---

### `controllers/`

**Papel:** orquestração fina da requisição HTTP.

| Faça | Não faça |
|------|----------|
| Parsear entrada com `schemas` (Zod) | Transações complexas |
| Chamar **um** método de service | Queries Sequelize |
| Mapear resultado para status JSON (`201`, `404`, …) | Integração S3/WhatsApp direta |
| Repassar `req.user` (JWT) ao service | Validar sequência de ponto |

```typescript
// Fluxo: req → schema.parse → service → res.status().json()
```

---

### `services/`

**Papel:** coração do domínio — regras de negócio, transações, coordenação entre agregados.

| Faça | Não faça |
|------|----------|
| Implementar RFs (validações, fluxos, side effects) | `req` / `res` do Express |
| `sequelize.transaction()` em operações multi-tabela | SQL cru espalhado |
| Chamar repositories do **mesmo** módulo | Importar repository interno de outro módulo |
| Chamar **services públicos** exportados de outro módulo | Lógica de formatação HTTP |
| Usar `shared/integrations/*` para S3, PDF, WhatsApp | Configurar rotas |

**Comunicação entre módulos (permitido):**

```typescript
// modules/orcamentos/services/aprovar_orcamento_service.ts
import { eventosService } from '../../eventos/services/eventos_public.js';
import { financeiroService } from '../../financeiro/services/financeiro_public.js';
```

Exporte APIs estáveis via `*_public.ts` ou `index.ts` explícito do módulo — nunca importe `repositories` alheios.

---

### `repositories/`

**Papel:** persistência — Sequelize, queries, includes, paginação.

| Faça | Não faça |
|------|----------|
| CRUD e queries otimizadas | Regra “aprovar orçamento gera evento” |
| Retornar modelos Sequelize ou DTOs simples | Validar JWT |
| Encapsular `findAndCountAll`, filtros, ordenação | Chamar Express |

---

### `models/`

**Papel:** definição Sequelize (tabelas, associações, hooks leves).

| Faça | Não faça |
|------|----------|
| `init` + `associate` alinhados a `modelagem_db.md` | Regra de negócio em hooks |
| `DataTypes.ENUM(...VALORES)` importando `*_VALUES` de `enum/` | Literais ENUM duplicados no model |
| Registrar associações no `index.ts` do módulo | Validar Zod |
| `timestamps` onde a modelagem exige | Importar services |

**Associações cross-módulo:** permitidas quando refletem FK real (ex.: `eventos` → `orcamentos`). Prefira associações dentro do mesmo módulo; para leitura cross-módulo use repository/service.

---

### `schemas/`

**Papel:** validação e tipagem de entrada nos **limites HTTP** (body, query, params).

| Faça | Não faça |
|------|----------|
| Schemas Zod por operação (`createClienteBodySchema`) | Lógica de negócio |
| `z.enum(MODULO_ENUM_VALUES)` importando de `enum/` | Lista de strings solta duplicando `enum/` |
| Mensagens de erro claras em português | Duplicar interfaces de domínio sem necessidade |
| `z.coerce` para query params numéricos | Importar Sequelize |

---

### `enum/`

**Papel:** valores e tipos enumerados **do módulo** — fonte única para Sequelize `ENUM`, Zod `z.enum` e campos tipados em interfaces.

| Faça | Não faça |
|------|----------|
| `as const` + type union + array de valores | Regra de negócio ou queries |
| Um arquivo por conceito (`user_tipo_enum.ts`) | Duplicar o mesmo enum em `interfaces/` |
| Reexportar tudo em `enum/index.ts` | `enum` TypeScript keyword (salvo exceção justificada) |
| Alinhar strings a `modelagem_db.md` | Importar Sequelize ou Express |

### `interfaces/`

**Papel:** contratos TypeScript do domínio — payloads de service, retornos; tipos vindos de `enum/`.

| Faça | Não faça |
|------|----------|
| `interface` / `type` puros | `import` de Sequelize |
| Importar tipos de `../enum/index.js` | Redefinir unions de enum inline (`'A' \| 'B'`) |
| Tipos usados por service, controller, repository | Lógica executável |
| DTOs de entrada/saída de service | Dependência de Express |

---

## Papéis de `shared/` (kernel)

**Regra:** `shared/` é **infraestrutura transversal**, não dono de regra de negócio de cliente/evento/equipe.

### `shared/config/`

- `database.ts` — instância Sequelize
- `s3.ts` — cliente AWS, `getS3BucketName()`, `assertS3Configured()`
- Variáveis de ambiente (sem secrets no código)

### `shared/middlewares/`

| Middleware | Papel |
|------------|--------|
| `authenticate` | Valida JWT, anexa `req.user` (`id`, `tipo`, permissions) |
| `authorize(...)` | ACL por permission/role |
| `error_handler.ts` | Erros padronizados (Zod, AppError, 500) |
| `upload` | multer configurado (memória para S3) |

### `shared/integrations/`

| Pasta | Papel |
|-------|--------|
| `storage/` | Upload/delete/exists S3 (`uploadToS3`, `deleteFromS3`, `StorageFolders`) |
| `evolution/` | WhatsApp (notificações) |
| `pdf/` | Geração PDF (relatórios) |

**S3:** infraestrutura via `.env` — **não** é integração configurável pelo cliente na UI (`integracao_config`).

### `shared/utils/`

Helpers genéricos: paginação, máscara CPF/CNPJ, `AppError`, normalização de login.

### `shared/database/`

Opcional: seeders. **Schema:** nesta fase usar `sequelize.sync()` no bootstrap (banco vazio); ver [`checklists/transversal.md`](./checklists/transversal.md) TX-00.

### O que **não** colocar em `shared/`

- Services de `clientes`, `eventos`, etc.
- Models de domínio (ficam no módulo)
- Regra “mínimo 3 fotos de promotora”

---

## Mapa módulo ↔ banco ↔ responsabilidade

| Módulo | Tabelas principais | Notas |
|--------|-------------------|--------|
| `users` | `users`, `usuarios_admin`, `membros`, `cargos`, `roles`, `permissions`, ACL | Login multi-identificador (email, username, CPF, CNPJ) |
| `clientes` | `clientes`, `clientes_pf`, `clientes_pj`, `clientes_pj_representantes` | Entidade única `clientes` + especialização |
| `orcamentos` | `orcamentos`, `orcamento_itens` | Aprovação → evento + receita (transação) |
| `eventos` | `eventos`, `evento_status_log`, cronograma, budget | Hub operacional |
| `equipe` | `funcoes`, `evento_membros`, `diarias`, `pontos`, `membro_fotos` | Ponto + fotos S3 + formulário |
| `formularios` | templates, versions, responses | Versionamento imutável após uso |
| `financeiro` | `receitas`, `parcelas`, `despesas`, `notas_fiscais`, plano de contas | Consistência transacional |
| `fornecedores` | `fornecedores`, `fornecedor_contatos`, `evento_fornecedores` | |
| `checklist` | `checklists`, `checklist_items` | |
| `notificacoes` | cron + adapters | WhatsApp, alertas |
| `relatorios` | — | PDF/CSV, leitura cross-módulo |

### Tabelas compartilhadas (sem módulo exclusivo)

- **`enderecos`** — CRUD via service em `shared` ou módulo `enderecos` futuro; referenciada por `endereco_id`
- **`empresa_config`** — módulo `users` ou `configuracoes` dedicado

---

## Modelagem — padrões críticos

### Identidade

```
users (email, username, senha_hash, tipo, ativo)
  → usuarios_admin | membros | clientes | fornecedores | clientes_pj_representantes
```

### Cliente

```
clientes (tipo PF|PJ, user_id, endereco_id, ativo)
  → clientes_pf | clientes_pj (1:1)
orcamentos.cliente_id → clientes.id
```

### Login (`AuthService`)

Resolver `users.id` na ordem: **email** → **username** → **CPF** (perfil) → **CNPJ** (perfil). CPF/CNPJ **não** em `users`.

### Auto-cadastro

Ler `empresa_config.autocadastro_*_ativo` → definir `users.ativo` + `*.ativo` do perfil.

### Promotora

Auto-cadastro: mínimo **3** fotos rosto + **3** corpo inteiro → `membro_fotos` + S3 (`StorageFolders.membrosCadastro`).

### Orçamento aprovado (transação)

1. Atualizar orçamento  
2. Criar evento  
3. Registrar receita (+ parcelas)  
4. Commit ou rollback

### Ponto

Sequência: entrada → intervalo (opcional) → saída; entrada/saída exigem **foto + formulário** (RF013, RF015, RF016).

---

## Regra de dependência

### Ordem de implementação (obrigatória)

Ver seção **Fluxo de trabalho → Ordem obrigatória**. Resumo:

`interface` → `model` → `schema` → `repository` → `service` → `controller` → `routes`

### Ordem de chamada em runtime (execução)

```
routes → controllers → services → repositories → models
                ↓           ↓
            schemas    interfaces (tipos)
                ↓
         shared/middlewares, shared/integrations, shared/utils
```

- **Proibido:** `models` → `services`, `repositories` → `controllers`, módulo A → `repositories` do módulo B.
- **Proibido:** criar `*_routes.ts` ou `*_controller.ts` antes de existir `*_interface.ts` e `*_service.ts` da mesma fatia.
- **Permitido:** módulo A → `services` exportados do módulo B; qualquer camada → `shared/*`; `interfaces` usadas por todas as camadas do **mesmo** módulo.

---

## Convenções de código

### Arquivos

Padrão: `{nome}_{camada}.ts` com **underscore** (módulos e `shared/`).

| Camada | Exemplo (módulo) | Exemplo (`shared/`) |
|--------|------------------|---------------------|
| Rotas | `cliente_routes.ts`, `ponto_routes.ts` | — |
| Controllers | `cliente_controller.ts` | — |
| Services | `cliente_service.ts`, `aprovar_orcamento_service.ts` | `storage_service.ts` |
| Repositories | `cliente_repository.ts` | — |
| Models | `cliente_model.ts` | — |
| Schemas | `create_cliente_schema.ts` | — |
| Enums | `user_tipo_enum.ts` (em `enum/`) | — |
| Interfaces | `cliente_interface.ts` | `storage_types.ts` |
| Middlewares | — | `authenticate_middleware.ts`, `error_handler.ts` |
| Utils | — | `app_error.ts`, `normalize_login.ts` |
| Config | — | `database.ts`, `s3.ts` |
| API pública | `eventos_public.ts` | — |

- Nomes compostos: `snake_case` (`aprovar_orcamento_service.ts`, não `aprovar-orcamento.service.ts`).
- **Proibido:** `cliente.routes.ts`, `storage.service.ts`, `error-handler.ts` como sufixo de camada.

### API REST

- Prefixo global: `/api`
- Módulos: `/api/clientes`, `/api/equipe/pontos`, `/api/orcamentos/:id/aprovar`
- Respostas de erro consistentes: `{ message, errors? }`
- Paginação: `page`, `limit`, `total`, `data`

### TypeScript

- ESM: imports com extensão `.js` no código compilado (`import x from './foo.js'`)
- `strict: true`
- Sem `any` deliberado; preferir `unknown` + narrow

### Segurança

- Senha sempre com **bcrypt** (nunca logar senha/hash)
- JWT com expiração; validar `users.ativo` e perfil `.ativo`
- ACL em rotas admin (`authorize('orcamentos:aprovar')`)
- Escopo em portais futuros: cliente só vê `cliente_id` próprio

---

## Fluxo de requisição (referência)

```
POST /api/equipe/pontos
  routes/ponto_routes.ts
    → authenticate, upload.single('foto')
    → PontoController.registrar
      → registrarPontoSchema.parse(req.body)
      → PontoService.registrar(userId, file, dto)
        → validar sequência RF016
        → uploadToS3(file, StorageFolders.pontos)
        → FormulariosService (módulo formularios) vincular resposta
        → PontoRepository.create(...)
      ← { ponto, url }
    ← 201 JSON
```

---

## Testes

- Espelhar estrutura: `modules/<dominio>/__tests__/`
- **Unit:** services com repositories mockados
- **Integração:** supertest + banco de teste (`NODE_ENV=test`)
- Cobrir regras críticas: aprovação orçamento, sequência ponto, mínimo fotos promotora, login por CPF

---

## Schema do banco (`sequelize.sync`)

Fase atual: **sem migrations** — nenhuma tabela criada ainda; o `server.ts` importa os models e chama `sequelize.sync()` para materializar o schema.

- Alinhar nomes de tabela/coluna a `modelagem_db.md`
- Ordem de implementação: `enum/` → `*_interface.ts` → `*_model.ts` → … (ver [`checklists/README.md`](./checklists/README.md))
- Registrar cada `*_model.ts` no `models/index.ts` do módulo antes do sync
- Associações entre models definidas após todos os models do domínio existirem
- Migrations (`sequelize-cli`) ficam para uma fase posterior, se necessário

---

## Estado atual do repositório

- **Em migração:** código legado em camadas horizontais globais → alvo `modules/<dominio>/`
- **Já existem:** `modules/users/models`, `shared/config`, `shared/integrations/storage`
- **Ao implementar:** preferir estrutura modular; não expandir legado sem necessidade
- Vocabulário: **membro** (não “promotora” em código novo, exceto função/cargo)

---

## Checklist antes de entregar (por fatia)

- [ ] Fatia identificada em `checklists/<modulo>.md` (ex.: `CLI-01`) e RFs relidos em `documentacao.md` + `requisitos-funcionais.md`
- [ ] `enum/` criado ou atualizado quando a fatia introduz valores enumerados
- [ ] Camadas criadas na ordem: enum → interface → model → schema → repository → service → controller → routes
- [ ] Tabelas/FKs conferidas com `modelagem_db.md`; model registrado no `models/index.ts`
- [ ] Validação Zod na borda HTTP (`*_schema.ts`)
- [ ] Regra de negócio no **service**, não no controller
- [ ] Transação onde há múltiplas escritas
- [ ] Sem import de repository cross-módulo
- [ ] Upload via `shared/integrations/storage` quando houver arquivo
- [ ] Erros tratados pelo `error_handler` middleware
- [ ] Tipos em `interfaces/`, sem Sequelize
- [ ] Rota registrada em `backend/src/routes/index.ts`
- [ ] Testes para fluxo crítico (quando a fatia pedir)
- [ ] Checkboxes da fatia atualizados em `checklists/<modulo>.md`

---

## Comandos úteis

```bash
cd backend
npm run dev          # desenvolvimento
npm run build        # compilar
npm run test         # testes
# schema via sequelize.sync() no server.ts (sem db:migrate nesta fase)
```

Variáveis: `.env` (ver `backend/.env.example`) — `DATABASE_URL`, `JWT_SECRET`, `AWS_*`, etc.

---

## Quando tiver dúvida

1. Qual **task**? → `checklists/<modulo>.md` + [`checklist_backend.md`](./checklist_backend.md).  
2. Qual **regra de negócio**? → `documentacao.md` (RF numerado).  
3. Qual **comportamento da API**? → `requisitos-funcionais.md` (seção do módulo).  
4. Qual **tabela/coluna**? → `modelagem_db.md`.  
5. Onde **colocar o arquivo**? → `readme.md` + estrutura deste guia.  
6. Em que **ordem codar**? → enum → interface → model → schema → repository → service → controller → routes.  
7. Prefira service + transação + API pública entre módulos.  
8. Pergunte ao usuário só se a regra estiver ausente em todos os documentos acima.

**Objetivo:** entregar fatias rastreáveis às tasks do checklist, com regras corretas em `documentacao.md`, contratos HTTP em `requisitos-funcionais.md`, e camadas sempre na ordem definida.
