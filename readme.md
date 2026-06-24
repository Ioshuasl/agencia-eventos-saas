# Agência Eventos SaaS

Plataforma SaaS de gestão de eventos para agências — promotoras, fornecedores, financeiro, formulários dinâmicos e notificações. Monorepo com **backend** (API REST modular) em desenvolvimento ativo.

> **Repositório dedicado Oppus (cliente final):** https://github.com/Ioshuasl/oppus — branch `master`.

> **Backend:** toda implementação, refatoração ou manutenção em `backend/` deve consultar o guia canônico no vault Obsidian: `C:\Users\ioshu\Brain\Pessoal\projetos\agencia-eventos-saas\agente-backend.md` (espelho: [`agent_backend.md`](./agent_backend.md)).

## Estrutura do repositório

```
oppus/
├── backend/          # API Node.js + Express + Sequelize
├── frontend/         # Interface React + Vite
├── scripts/          # Utilitários (ex.: geração de services)
├── documentacao.md   # Requisitos funcionais e não funcionais
└── modelagem_db.md   # Modelagem do banco por domínio
```

---

## Arquitetura de software

Decisões derivadas de `documentacao.md` (escopo, RFs, RNFs) e `modelagem_db.md` (7 domínios de dados com FKs entre si).

### Contexto do sistema

O Oppus cobre o **ciclo completo de eventos**: orçamento → evento → equipe/diárias → ponto com evidência → formulários versionados → financeiro → checklist. Há dois perfis de uso:

| Perfil | Papel |
|--------|--------|
| **Usuário interno** | Gestão de clientes, eventos, equipe, fornecedores, financeiro e relatórios |
| **Freelancer (membro)** | Agenda, registro de ponto, formulários e despesas em campo (mobile-first) |

A entidade **evento** é o hub operacional; **ponto** concentra diária, formulário e foto; **users** centraliza autenticação (RNF011–RNF014, RNF015–RNF017).

### Decisão: estilo arquitetural

| Opção avaliada | Decisão | Motivo |
|----------------|---------|--------|
| **Microsserviços** | Não (por enquanto) | Domínio fortemente acoplado no mesmo banco (ex.: aprovar orçamento gera evento + receita); equipe pequena; custo operacional alto para o estágio atual |
| **Monólito** | Sim | Um deploy backend + um frontend; transações e consistência financeira no mesmo processo |
| **MVC clássico** | Parcial | React é a *View*; API usa *Controller* + *Model* (Sequelize), mas a lógica de negócio não deve ficar nos controllers |
| **Camadas horizontais puras** | Evoluir | É o padrão **atual**, mas espalha o mesmo domínio em várias pastas (`controller/Evento`, `models/Evento`, `routes/EventoRoutes`…) |
| **Modular por domínio** | **Adotar** | Alinha com RNF020/RNF021, com a modelagem do banco e facilita multi-tenant futuro (RNF010) sem reescrever tudo |

**Conclusão:** **monólito modular** — um único repositório e um único processo Node, organizado por **módulos de domínio (vertical slices)**, com **camadas internas** em cada módulo. Não é microsserviço; é preparação para extrair um módulo depois, se necessário.

```
┌─────────────────────────────────────────────────────────────┐
│                    MONÓLITO MODULAR (Oppus)                  │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌───────┐ │
│  │  users  │ │ clientes│ │ eventos │ │ equipe  │ │ finan.│ │
│  │ módulo  │ │ módulo  │ │ módulo  │ │ módulo  │ │ módulo│ │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └───┬───┘ │
│       │           │           │           │          │     │
│       └───────────┴───────────┴───────────┴──────────┘     │
│                         shared/ (kernel)                    │
│              config · middlewares · database · utils        │
└─────────────────────────────────────────────────────────────┘
                              │
                    PostgreSQL (único schema)
```

### Organização: módulo + camadas (híbrido)

**Primário:** pastas por **módulo/domínio** (alinhado aos blocos de `modelagem_db.md`).  
**Secundário:** dentro de cada módulo, **camadas horizontais** com responsabilidades fixas:

| Camada | Responsabilidade |
|--------|------------------|
| `routes` | HTTP: métodos, paths, middlewares de rota |
| `controllers` | Orquestração fina: valida entrada, chama service, devolve HTTP |
| `services` | Regras de negócio, transações, integração entre agregados |
| `repositories` | Acesso a dados (Sequelize); queries e persistência |
| `models` | Entidades/tabelas Sequelize do módulo |
| `schemas` | Validação **Zod** nos limites HTTP (entrada/query/body) |
| `interfaces` | Contratos **TypeScript** do domínio (`interface` / `type`): entidades lógicas, payloads de service, retornos tipados entre camadas |

**Regra de dependência (backend):** `routes → controllers → services → repositories → models`. Tipos em `interfaces/` podem ser usados por qualquer camada **do mesmo módulo**, mas não referenciam implementações (sem import de Sequelize nos arquivos `*_interface.ts` quando possível).

Módulos **não importam** implementação interna de outros módulos — apenas contratos públicos (`services` exportados ou eventos internos futuros).

**Integrações externas** (Evolution/WhatsApp, S3, Bradesco, OpenAI, Puppeteer) ficam em `shared/integrations/` ou `modules/notificacoes/adapters/`, nunca espalhadas nos controllers.

### Mapa de domínios (bounded contexts)

Correspondência entre documentação, banco e módulos de código:

| Módulo | Origem (`modelagem_db.md`) | Principais RFs (`documentacao.md`) |
|--------|----------------------------|-------------------------------------|
| `users` | Usuários / ACL (CRUD, autenticação, cargos, roles) | RF051–RF054, RF012 |
| `clientes` | Clientes PF/PJ | RF001 |
| `orcamentos` | Orçamentos e itens | RF002–RF005 |
| `eventos` | Eventos, status log | RF006–RF008 |
| `equipe` | Membros, funções, diárias, pontos | RF009–RF017, RF058–RF059 |
| `formularios` | Templates, versões, respostas | RF018–RF039, RF060 |
| `financeiro` | Receitas, despesas, parcelas, pagamentos | RF044–RF050, RF061 |
| `fornecedores` | Fornecedores, evento_fornecedores | RF040–RF043 |
| `checklist` | Checklists e itens | RF055–RF057 |
| `notificacoes` | Cron + WhatsApp (transversal) | Alertas operacionais e financeiros |
| `relatorios` | Exportação PDF/CSV | RF036–RF037 |

> No código legado, **promotora** equivale a **membro** da equipe; na reorganização, preferir o vocabulário do domínio (`equipe` / `membros`).

### Estrutura de pastas planejada — Backend

Estado **atual:** camadas horizontais em `backend/src/` (`controller/`, `models/`, `routes/`, `services/`, …).  
Estado **alvo:** migração gradual para:

```
backend/src/
├── app.ts
├── server.ts
├── shared/                          # Kernel compartilhado
│   ├── config/                      # database, s3, sequelize
│   ├── middlewares/                 # authenticate (JWT), error-handler, upload
│   ├── database/                    # migrations, seeders (ou na raiz do backend)
│   ├── utils/
│   └── integrations/                # Evolution, S3, bancos, OpenAI, Pdf
│       ├── evolution/
│       ├── storage/
│       └── pdf/
├── modules/
│   ├── users/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── models/
│   │   ├── interfaces/          # contratos TS do módulo (domínio / service)
│   │   └── schemas/
│   ├── clientes/
│   ├── orcamentos/
│   ├── eventos/
│   ├── equipe/
│   ├── formularios/
│   ├── financeiro/
│   ├── fornecedores/
│   ├── checklist/
│   ├── notificacoes/
│   │   ├── services/
│   │   ├── interfaces/
│   │   └── cron/
│   └── relatorios/
└── routes/
    └── index.ts                     # Agrega routers de cada módulo → /api
```

Os módulos **clientes**, **orcamentos**, **eventos**, **equipe**, **formularios**, **financeiro**, **fornecedores**, **checklist** e **relatorios** seguem a mesma fatia que **users**: `interfaces/` + demais camadas acima.

O `routes/index.ts` permanece como **composition root**: importa apenas `*_routes.ts` de cada módulo e monta o prefixo `/api`.

### Estrutura de pastas planejada — Frontend

Dois **subprodutos de UI** no mesmo SPA (perfis distintos da documentação):

| Área | Usuário | Foco UX |
|------|---------|---------|
| `admin/` | Usuário interno | Dashboard, gestão, financeiro, relatórios |
| `operacional/` | Freelancer | Agenda, bater ponto, formulários (mobile-first) |

```
frontend/src/
├── app/                             # Bootstrap: providers, rotas raiz
│   ├── App.tsx
│   └── routes/
│       ├── index.tsx
│       ├── admin.routes.tsx
│       └── operacional.routes.tsx
├── shared/                          # Cross-cutting UI
│   ├── components/ui/               # shadcn (botão, dialog, …)
│   ├── components/layout/           # Sidebar, shells
│   ├── hooks/
│   ├── lib/
│   ├── utils/
│   └── types/                       # Tipos genéricos (paginação, API error)
├── modules/
│   ├── users/
│   │   ├── api/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── schemas/
│   │   └── types/
│   ├── clientes/
│   ├── orcamentos/
│   ├── eventos/
│   ├── equipe/
│   ├── formularios/
│   ├── financeiro/
│   ├── fornecedores/
│   ├── checklist/
│   └── dashboard/
└── assets/
```

Dentro de cada módulo frontend: **`pages`** (telas), **`components`** (específicos do domínio), **`api`** (cliente HTTP), **`schemas`** (Zod), **`types`**. Componentes reutilizáveis entre módulos ficam em `shared/`.

### Fluxo de uma requisição (ex.: registrar ponto)

```
[Promotora UI] operacional/equipe/pages/RegistrarPonto
       │  axios
       ▼
[API] POST /api/equipe/pontos
       │  modules/equipe/routes
       ▼
  controller → service (valida sequência RF016, exige foto+form RF013/015)
       │              → repository (diarias, pontos)
       │              → modules/formularios (resposta vinculada)
       ▼
  PostgreSQL + S3 (foto)
```

### Estado atual vs. evolução

| Aspecto | Hoje | Próximo passo |
|---------|------|----------------|
| Backend | Camadas horizontais globais | Mover um domínio por vez para `modules/<nome>/` |
| Frontend | `pages/Admin`, `pages/Promotora`, `api/` por entidade | Renomear para `modules/` + `admin` / `operacional` |
| Testes | Jest em estrutura legada | Espelhar `modules/*/tests/` |
| Multi-tenant | Não implementado | `tenant_id` nas tabelas + middleware em `shared/` quando RNF010 for priorizado |

**Não fazer agora:** separar em microsserviços, criar repositórios por serviço ou duplicar bancos por domínio.

### Referências internas

- Requisitos e UX: [`documentacao.md`](./documentacao.md)
- Tabelas e FKs por domínio: [`modelagem_db.md`](./modelagem_db.md)

---

## Stack geral

| Camada        | Tecnologias principais                          |
|---------------|--------------------------------------------------|
| Linguagem     | TypeScript (backend e frontend)                  |
| Runtime       | Node.js 22 (Alpine, via Docker)                  |
| Banco de dados| PostgreSQL (`pg` + Sequelize ORM)                |
| API           | Express 5                                        |
| UI            | React 19 + Vite 7 + Tailwind CSS 4               |
| Deploy        | Docker multi-stage (backend e frontend)          |

---

## Backend

### Runtime e linguagem

- **Node.js 22** (`node:22-alpine`)
- **TypeScript 5.9** — compilação com `tsc`; desenvolvimento com `ts-node-dev`
- **Express 5** — servidor HTTP e rotas da API

### Banco de dados e ORM

- **PostgreSQL** — driver `pg` + `pg-hstore`
- **Sequelize 6** — models, migrations e queries
- **sequelize-cli** — migrations (`npm run db:migrate`)

### Autenticação e validação

- **jsonwebtoken** — tokens JWT
- **bcrypt** — hash de senhas
- **zod** — validação de schemas
- **cors** — controle de origem das requisições

### Processamento de arquivos e mídia

- **multer** — upload de arquivos
- **sharp** — manipulação de imagens
- **archiver** — compactação de arquivos (ZIP)

### Geração de documentos e automação

- **puppeteer** — geração de PDFs (HTML → PDF); no Docker usa Chromium do Alpine
- **node-cron** — tarefas agendadas (notificações, relatórios, etc.)

### Integrações e serviços externos

- **axios** — chamadas HTTP a APIs externas
- **aws-sdk** — armazenamento de arquivos (S3)
- **openai** — recursos de IA (ex.: contexto de chat)
- **node-forge** — criptografia/certificados (integrações bancárias)
- Serviços no código: **Evolution API** (WhatsApp), **Bradesco**, entre outros

### Utilitários

- **dotenv** — variáveis de ambiente
- **date-fns** — datas e formatação

### Testes

- **Jest 30** + **ts-jest** + **supertest** — testes unitários e de integração da API
- **cross-env** — `NODE_ENV=test` nos scripts de teste

### Scripts (`backend/package.json`)

| Script              | Descrição                                      |
|---------------------|------------------------------------------------|
| `npm run dev`       | Desenvolvimento com hot-reload (`ts-node-dev`) |
| `npm run build`     | Compila TypeScript e copia `src/assets`        |
| `npm run start`     | Sobe a API a partir de `dist/`                 |
| `npm run start:prod`| Alias de produção (`start`)                    |
| `npm run test`      | Executa Jest em ambiente de teste              |
| `npm run db:migrate`| Roda migrations do Sequelize                   |

### Docker (`backend/DockerFile`)

Build **multi-stage**:

1. **Builder** — `node:22-alpine`, `npm install`, `npm run build`
2. **Produção** — imagem final com:
   - Chromium e dependências para o Puppeteer no Alpine
   - Apenas dependências de produção (`npm install --omit=dev`)
   - `dist/`, assets (`src/assets` e `dist/assets`), config Sequelize
   - Pasta `temp/` com permissões de escrita
   - Porta **3000**
   - Comando: `npm run start:prod`

Variáveis relevantes no container: `PUPPETEER_SKIP_CHROMIUM_DOWNLOAD`, `PUPPETEER_EXECUTABLE_PATH`.

---

## Frontend

### Runtime e build

- **React 19** + **React DOM**
- **Vite 7** — dev server, bundler e preview
- **TypeScript 5.9** — checagem de tipos (`tsc -b` no build)

### Roteamento e estado de formulários

- **react-router-dom 7** — roteamento SPA
- **react-hook-form** + **@hookform/resolvers** — formulários
- **zod** — validação alinhada ao backend

### UI e estilo

- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **Radix UI** — primitivos acessíveis (dialog, select, tabs, accordion, etc.)
- **shadcn/ui** (padrão) — `class-variance-authority`, `clsx`, `tailwind-merge`, `tailwindcss-animate`
- **lucide-react** — ícones
- **framer-motion** — animações
- **next-themes** — tema claro/escuro
- **sonner** + **react-toastify** — notificações/toasts

### Dados e HTTP

- **axios** — cliente HTTP para a API
- **jwt-decode** — leitura do payload do JWT no cliente

### Componentes e UX

- **recharts** — gráficos (dashboard)
- **react-day-picker** + **date-fns** — calendários e datas
- **react-imask** — máscaras de input
- **cmdk** — command palette
- **html2pdf.js**, **file-saver**, **jszip** — exportação e download de arquivos/PDFs

### Qualidade de código

- **ESLint 9** + **typescript-eslint** + plugins React

### Scripts (`frontend/package.json`)

| Script           | Descrição                    |
|------------------|------------------------------|
| `npm run dev`    | Servidor de desenvolvimento  |
| `npm run build`  | Build de produção (`dist/`)  |
| `npm run preview`| Preview do build             |
| `npm run lint`   | Lint do projeto              |

### Docker (`frontend/Dockerfile`)

Build **multi-stage**:

1. **Builder** — `node:22-alpine`
   - Recebe `VITE_API_URL` (build arg / env) para embutir a URL da API no bundle
   - `npm run build` → saída em `dist/`
2. **Produção** — **nginx:stable-alpine**
   - Serve arquivos estáticos em `/usr/share/nginx/html`
   - `nginx.conf` com fallback para `index.html` (suporte ao React Router)
   - Porta **80**

---

## Fluxo de deploy (resumo)

```
┌─────────────┐     HTTP/API      ┌─────────────┐
│   Frontend  │ ────────────────► │   Backend   │
│  Nginx :80  │                   │  Node :3000 │
└─────────────┘                   └──────┬──────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    ▼                      ▼                      ▼
              PostgreSQL                  S3                 Evolution API
                                         (AWS)                 (WhatsApp)
```

- **Frontend**: variável `VITE_API_URL` definida no build (ex.: Easypanel).
- **Backend**: variáveis de ambiente para banco, JWT, AWS, APIs bancárias, Evolution, OpenAI, etc. (via `.env` em desenvolvimento).

---

## Requisitos para desenvolvimento local

- **Node.js** 22+ (recomendado, alinhado aos Dockerfiles)
- **PostgreSQL**
- **npm** (ou compatível) em `backend/` e `frontend/`

### Comandos rápidos

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (outro terminal)
cd frontend
npm install
npm run dev
```

Configure `.env` no backend e, no frontend, a URL da API (ex.: `VITE_API_URL` no `.env` para o Vite em dev).
