# Prompt — Orquestração Oppus Backend

Copie o bloco abaixo para o agente orquestrador (sessão pai).  
Batch: `batch/oppus-mvp.json` · Run completo: `batch/orquestracao-run-prompt.md`

O batch cobre **três trilhas** (ver `trilhas` e `batch.trilha_ativa` no JSON):

| `batch.trilha_ativa` | Fila no JSON | Fonte vault |
|----------------------|--------------|-------------|
| `critica` | `execution_order` | `01-trilha-critica.md` |
| `paralela` | `execution_order_paralela` | `02-trilha-paralela.md` |
| `backlog` | `execution_order_backlog` | `03-backlog.md` |

**Estado atual (2026-06-14):** crítica **21/21 done** · paralela **13/13 done** · trilha ativa **`backlog`** · próximo **OPPUS-33** (`batch.current`)

> **Fonte de verdade:** sempre `batch.trilha_ativa` e `execution_order_*` em `batch/oppus-mvp.json` — as seções abaixo são referência rápida, não substituem o JSON.

---

## Prompt (orquestrador)

```
Orquestre o batch Oppus backend definido em batch/oppus-mvp.json.

Repositório: c:\Users\ioshu\oppus
Vault: C:/Users/ioshu/Brain/Pessoal/projetos/agencia-eventos-saas

─── RESOLVER FILA (antes de cada card) ───

1. Leia batch/oppus-mvp.json.
2. Trilha ativa: batch.trilha_ativa (critica | paralela | backlog).
3. Fila da trilha:
   - critica   → execution_order
   - paralela  → execution_order_paralela
   - backlog   → execution_order_backlog
4. Cards executáveis na fila:
   - status "pending" → sempre executar
   - status "ready"   → executar **somente** se trilha_ativa == "paralela"
   - status "done"    → pular
5. Ordem: percorrer a fila da trilha ativa; primeiro card executável encontrado.

Se a fila da trilha ativa estiver vazia (todos done):
  - trilhas[trilha_ativa].status = "completed"
  - Reportar conclusão da trilha e PARAR
  - Não avançar trilha_ativa automaticamente — usuário define próxima trilha no JSON

Para cada OPPUS executável na fila da trilha ativa:

─── 1. PREPARAR CARD ───

1.1. Leia batch/oppus-mvp.json.
1.2. Atualize batch:
     - batch.current = OPPUS-n
     - batch.status = "in_progress"
     - batch.started_at = agora (ISO) se for o primeiro card pending
     - cards[OPPUS-n].status = "in_progress"
1.3. Atualize vault:
     - STATUS.yaml: execucao.now = OPPUS-n
     - slice: status now (se aplicável)
1.4. (Opcional) Plane Iaxion: card → "Fazendo" via PLANE_IAXION_* em env.md

─── 2. BRIEF DE IMPLEMENTAÇÃO (obrigatório antes do subagente) ───

Monte o brief lendo integralmente a slice vault cards[OPPUS-n].slice_vault
(roadmap/slices/OPPUS-{n}-*.md) e documentos fonte:

- RFs, depends_on, tabelas, checkboxes pendentes
- documentacao.md (regras de negócio)
- modelagem-db.md (colunas, FKs)
- estado-codigo-backend.md (o que já existe)
- cards[OPPUS-n] do batch (operacao, routes, modulos_envolvidos)

O brief deve listar:
- Camadas a implementar (enum → interface → model → schema → repository → service → controller → routes)
- Endpoints exatos (método + path)
- Ordem de entrega HTTP por endpoint: código → openapi.yaml → postman JSON → curl → próximo endpoint

─── 3. DISPARAR SUBAGENTE (um por vez — aguardar 100% antes do próximo) ───

Lance UM subagente com o brief acima + instruções abaixo.
PROIBIDO disparar outro subagente até o atual concluir e passar todos os gates.

Skills e credenciais OBRIGATÓRIAS do subagente (ler antes de codar):

  @c:\Users\ioshu\.cursor\skills\obsidian-vault\SKILL.md
  C:/Users/ioshu/Brain/Pessoal/projetos/agencia-eventos-saas/agente-backend.md
  C:/Users/ioshu/Brain/env.md

  (Nota: .cursor/rules/oppus-backend-agente.mdc foi removido — fonte canônica é agente-backend.md no vault.)

Credenciais (NUNCA commitar .env nem env.md):
- backend/.env local — copiar valores necessários de env.md (POSTMAN_API_KEY, DATABASE_URL, JWT_SECRET, etc.)
- Plane: seção PLANE_IAXION_* em env.md

Anchor (padrão reutilizável): OPPUS-30 (INT-01) — transação cross-module.

─── 4. REGRAS DO SUBAGENTE (incluir no prompt do subagente) ───

Implementar a slice OPPUS-{n} seguindo agente-backend.md.

Por CADA endpoint implementado ou modificado, nesta ordem:

  a) Código (camadas até routes)
  b) backend/src/docs/openapi.yaml — path, schemas, exemplos, erros
  c) postman/Oppus-Apii.postman_collection.json — request na pasta do módulo
  d) backend/curl/<modulo>/<arquivo>.json — body de teste versionado
  e) curl.exe — testar o endpoint (API em npm run dev)
     - PowerShell: usar curl.exe (não o alias curl)
     - JWT: POST /api/auth/login → Authorization: Bearer TOKEN
     - Body: curl.exe ... --data-binary "@curl/<modulo>/<arquivo>.json"
     - Registrar: método, path, status HTTP, resumo
  f) Somente então passar ao próximo endpoint da slice

Após TODOS os endpoints da slice:

  g) npm run postman:sync em backend/
     - POSTMAN_API_KEY: ler de C:/Users/ioshu/Brain/env.md → copiar para backend/.env
     - NUNCA rodar sync sem ter atualizado o JSON local antes
  h) npm run build em backend/
  i) Vault:
     - marcar checkboxes [x] na slice
     - adicionar seção ## Endpoints (um bloco por rota — ver agente-backend.md)
     - adicionar seção ## Evidência curl (tabela rota → HTTP → resultado)
     - status: done, atualizado: hoje
     - STATUS.yaml: slice done + execucao.now → próximo da fila da trilha ativa
     - estado-codigo-backend.md atualizado
     - Se trilha paralela: atualizar 02-trilha-paralela.md se aplicável
     - Se trilha backlog: atualizar 03-backlog.md se aplicável

─── 5. AGUARDAR CONCLUSÃO ───

Aguarde o subagente terminar. Não avance na fila até validar gates.

─── 6. VALIDAR GATES OBJETIVOS ───

Para cards[OPPUS-n], verificar gates em batch/oppus-mvp.json:

| Gate | Critério |
|------|----------|
| vault_slice | Todos checkboxes [x] na slice |
| vault_endpoints | Seção `## Endpoints` na slice: cada rota com endpoint, objetivo, path, body/query e exemplo de resposta |
| vault_evidencia_curl | Seção ## Evidência curl preenchida |
| openapi | Paths da slice presentes em backend/src/docs/openapi.yaml |
| postman_local | Requests em postman/Oppus-Apii.postman_collection.json |
| postman_sync | npm run postman:sync executado com sucesso |
| curl | JSON em backend/curl/ + cada rota testada com curl.exe |
| build | npm run build OK em backend/ |
| vault_status_yaml | STATUS.yaml atualizado |
| vault_estado_codigo | estado-codigo-backend.md atualizado |

Se depends_on não satisfeito → BLOCKER (não marcar done).
Validar depends_on: cada slice_id em depends_on deve ter card correspondente com status "done" no batch (ou pré-requisito documentado como satisfeito).

─── 7. FINALIZAR CARD ───

Se TODOS os gates OK:
  - cards[OPPUS-n].status = "done"
  - cards[OPPUS-n].gates = todos true
  - cards[OPPUS-n].completed_at = agora (ISO)
  - batch.concluidas += 1
  - Incrementar contador da trilha (concluidas_paralela / concluidas_backlog conforme trilha_ativa)
  - Plane → "Feito" (se API disponível)
  - Persistir batch/oppus-mvp.json

Se algum gate falhar → BLOCKER. Parar orquestração. Reportar gate falho + evidência.

─── 8. PRÓXIMO CARD ───

Somente após passo 7 OK:
  - batch.current = próximo card executável na fila da trilha ativa
  - Repetir do passo 1

Quando não houver mais executáveis na trilha ativa:
  - trilhas[batch.trilha_ativa].status = "completed"
  - batch.status = "pending" (aguardando próxima trilha) ou "done" se todas as trilhas alvo concluídas
  - Reportar: trilha X concluída (N/N) · sugerir batch.trilha_ativa para próximo run

─── REGRAS GLOBAIS ───

- Um subagente por vez. Nunca paralelizar cards.
- Pular cards "done". Na paralela, executar também "ready".
- Não inventar escopo além da slice.
- Não commitar .env, env.md, credenciais.
- Pare em BLOCKER real. Continue automaticamente entre cards OK **na mesma trilha**.
- Em conflito: vault (agente-backend.md + slice) prevalece sobre código legado.
- Trocar trilha: editar batch.trilha_ativa no JSON antes de novo run (critica → paralela → backlog).
```

---

## Template — prompt do subagente (preencher por card)

O orquestrador copia e preenche `{...}` ao disparar cada subagente:

```
Implemente a fatia OPPUS-{n} ({slice_id}) do backend Oppus.

## Brief
{cole aqui o brief montado no passo 2}

## Batch card
- batch_id: oppus-mvp
- oppus: OPPUS-{n}
- slice: {slice_id}
- modulo: {modulo}
- operacao: {operacao}
- routes: {routes}
- depends_on: {depends_on}
- slice_vault: {slice_vault}

## Skills obrigatórias (ler ANTES de codar)
@c:\Users\ioshu\.cursor\skills\obsidian-vault\SKILL.md
C:/Users/ioshu/Brain/Pessoal/projetos/agencia-eventos-saas/agente-backend.md
C:/Users/ioshu/Brain/env.md

## Credenciais
- Ler C:/Users/ioshu/Brain/env.md
- Aplicar em backend/.env (POSTMAN_API_KEY, DB, JWT) — nunca commitar

## Entrega por endpoint (ordem obrigatória)
Para cada endpoint desta slice:
1. Código (enum → … → routes)
2. backend/src/docs/openapi.yaml
3. postman/Oppus-Apii.postman_collection.json
4. backend/curl/<modulo>/*.json
5. curl.exe testado (registrar evidência)

Após todos os endpoints:
6. npm run postman:sync (backend/)
7. npm run build (backend/)
8. Atualizar slice vault: [x] + ## Endpoints (obrigatório) + ## Evidência curl + STATUS.yaml + estado-codigo-backend.md

## Proibido
- Pular openapi ou postman em endpoint novo/alterado
- Rodar postman:sync sem editar JSON local antes
- Marcar done sem curl.exe testado em cada rota
- Marcar done sem ## Endpoints completo no vault (cada rota documentada)
- Commitar .env ou env.md

Retorne ao orquestrador:
- Lista de endpoints entregues
- Confirmação de ## Endpoints preenchido na slice
- Tabela evidência curl
- Gates atendidos (sim/não)
- BLOCKER se houver
```

---

## Template — documentação de endpoints no vault (obrigatório)

Cada slice concluída deve ter `## Endpoints` com um bloco por rota. Modelo (detalhe completo em `agente-backend.md`):

```markdown
### {MÉTODO} {path}

**Endpoint:** `{MÉTODO} {path}`
**Objetivo:** {descrição}
**Path:** `{MÉTODO} {path}`
**Query:** {params ou —}
**Body:** {JSON ou —}
**Resposta ({status}):** {JSON de exemplo}
**Erros relevantes:** {404, 409… ou —}
```

---

## Fila atual (referência rápida)

Estado em `batch/oppus-mvp.json` · Run completo: **`batch/orquestracao-run-prompt.md`**

### Trilha crítica — `completed` (21/21)

Todas done. Fila: `execution_order`. Não reexecutar salvo reset manual de status.

### Trilha paralela — `completed` (13/13)

Todas done (inclui OPPUS-67 REL-01). Fila: `execution_order_paralela`. Não reexecutar salvo reset manual.

### Trilha backlog — `active` ← **batch.trilha_ativa**

Próximo: **OPPUS-33** FRM-03 (`batch.current`)

| Status | Detalhe |
|--------|---------|
| **Pendentes** | 32 cards em `execution_order_backlog` |
| **Done fora da fila** | OPPUS-52 (FIN-06), OPPUS-58 (FRM-06) — entregues antes do run backlog |
| **Deps OK agora** | Ver `trilhas.backlog.ready_deps_ok` no JSON (19 cards) |
| **Bloqueados por cadeia** | Ver `trilhas.backlog.bloqueados_cadeia` no JSON (13 cards) |

Ordem sugerida (`execution_order_backlog`):

```
OPPUS-33 → 37 → 40 → 43 → 45 → 49 → 50 → 51 → 54 → 60 → 62 → 63 → 64 → 65 → 66
→ 68 → 69 → 73 → 74 → 75 → 76 → 77 → 78 → 79 → 80 → 81 → 82 → 83 → 84 → 85 → 86 → 87
```

Grupos em `trilhas.backlog.grupos`: IDENT (79–83), PRT (84–87), NTF (63–66), REL (68–69), exports (73–78), demais operacionais.
