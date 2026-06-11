# Roadmap backend — Oppus

> **Fonte única de conhecimento:** vault Obsidian  
> `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`

| Recurso | Caminho no vault |
|---------|------------------|
| **Agente backend** | `agente-backend.md` (fonte canônica — **consulta obrigatória** antes de alterar `backend/`) |
| **Trilha crítica (`now`)** | `roadmap/01-trilha-critica.md` — **consultar primeiro** |
| **Trilha paralela (`ready`)** | `roadmap/02-trilha-paralela.md` |
| **Backlog** | `roadmap/03-backlog.md` |
| **Dashboard** | `roadmap/00-dashboard.md` |
| **Status (YAML)** | `roadmap/STATUS.yaml` — **88 slices** ativas |
| **Fatias executáveis** | `roadmap/slices/OPPUS-{N}-*.md` |
| **Índice por módulo** | `roadmap/modulos/*.md` |
| **Convenções (resumo)** | `roadmap/convencoes-desenvolvimento.md` |
| **Validação** | `roadmap/_scripts/validate_vault.ps1` |
| **Plano tasks/sprints (proposta)** | `roadmap/planejamento-tasks-sprints.md` — fila OPPUS-1…87 |

**Espelho no repo:** [`agent_backend.md`](./agent_backend.md) aponta para `agente-backend.md` no vault — não editar no repo.

**Postman:** após editar `postman/Oppus-Apii.postman_collection.json`, rode `npm run postman:sync` em `backend/` ou mantenha `npm run postman:watch` em segundo plano.

**Requisitos e modelagem** permanecem no repo: `documentacao.md`, `requisitos-funcionais.md`, `modelagem_db.md`.

---

Redirects na raiz do vault (`clientes.md`, `users.md`, …) apontam para `modulos/`. Conteúdo legado em `roadmap/_arquivo/`.

Os arquivos `checklist_backend.md` e `checklists/` estão **deprecados** — não atualizar.
