# Checklists do backend — Oppus

Planejamento de entrega da API em fatias verticais, no estilo workspace (índice geral + board por módulo).

## Documentos fonte

| Arquivo | Uso |
|---------|-----|
| [`../checklist_backend.md`](../checklist_backend.md) | Índice geral, fases, progresso, dependências |
| [`../documentacao.md`](../documentacao.md) | RFs numerados (canônico) |
| [`../requisitos-funcionais.md`](../requisitos-funcionais.md) | Detalhe operacional por módulo |
| [`../modelagem_db.md`](../modelagem_db.md) | Tabelas e FKs |
| [`../readme.md`](../readme.md) | Arquitetura e mapa de módulos |
| [`../agent_backend.md`](../agent_backend.md) | Convenções de implementação |

## Legenda de status

| Marca | Significado |
|-------|-------------|
| `[ ]` | Não iniciado |
| `[~]` | Em progresso (camadas parciais) |
| `[x]` | Concluído (DoD da fatia) |
| `[—]` | Futuro / fora do escopo atual |

## Papel de cada camada (ordem de implementação)

Implementar **sempre nesta ordem** dentro de cada fatia (detalhes em [`agent_backend.md`](../agent_backend.md) → pasta `enum/`):

| Ordem | Camada | Papel |
|-------|--------|--------|
| 0 | `enum/` | Valores enumerados do módulo (`*_enum.ts` + `index.ts` barrel) — fonte única para model, Zod e interfaces |
| 1 | `*_interface.ts` | Contratos TypeScript; importar tipos de `enum/`. **Sem** Sequelize nem Express. |
| 2 | `*_model.ts` | Mapeamento ORM (Sequelize); `ENUM` com valores de `enum/`. Tabelas via **`sequelize.sync()`**. |
| 3 | `*_schema.ts` | Validação **Zod** (`z.enum` a partir de `enum/`). |
| 4 | `*_repository.ts` | Acesso a dados: queries, `find`, `create`. |
| 5 | `*_service.ts` | Regras de negócio, transações, services exportados de outros módulos. |
| 6 | `*_controller.ts` | HTTP fino: schema → service → JSON. |
| 7 | `*_routes.ts` | Express + registrar em `backend/src/routes/index.ts`. |

**Banco de dados:** não usar `sequelize-cli` / migrations nesta fase. Ao adicionar `*_model.ts`, registrar no `models/index.ts` do módulo; o `server.ts` chama `sequelize.sync()` após importar todos os models (ver **TX-00**). Banco ainda vazio — `sync()` cria o schema.

**Após as camadas:** testes (service + rota crítica, quando aplicável).

### Regra de dependência em runtime

```
*_routes.ts → *_controller.ts → *_service.ts → *_repository.ts → *_model.ts
                    ↓                ↓
               *_schema.ts    *_interface.ts
```

## Template de fatia (copiar por feature)

```markdown
### MOD-XX — Título
**RFs:** RF… | **Tabelas:** `…` | **Depende:** MOD-YY

- [ ] `enum/` (`*_enum.ts` + `index.ts`, se houver valores enumerados)
- [ ] `*_interface.ts`
- [ ] `*_model.ts`
- [ ] `*_schema.ts`
- [ ] `*_repository.ts`
- [ ] `*_service.ts`
- [ ] `*_controller.ts`
- [ ] `*_routes.ts` → `routes/index.ts`
- [ ] testes
```

## IDs das fatias

| Prefixo | Módulo / área |
|---------|----------------|
| `TX` | Transversal / Fase 0 |
| `USR` | `modules/users` |
| `CLI` | `modules/clientes` |
| `ORC` | `modules/orcamentos` |
| `EVT` | `modules/eventos` |
| `EQU` | `modules/equipe` |
| `FRM` | `modules/formularios` |
| `FIN` | `modules/financeiro` |
| `FOR` | `modules/fornecedores` |
| `CHK` | `modules/checklist` |
| `NTF` | `modules/notificacoes` |
| `REL` | `modules/relatorios` |
| `DSH` | Dashboard (API agregada) |
| `CFG` | Configurações da empresa |
| `PRT` | Portais (futuro) |

## Como atualizar

1. Marque checkboxes na fatia do módulo em que está trabalhando.
2. Quando a fatia estiver `[x]`, atualize a contagem na tabela de [`checklist_backend.md`](../checklist_backend.md).
3. Cross-cutting: detalhe só em [`transversal.md`](./transversal.md); nos módulos, referencie `TX-XX`.
