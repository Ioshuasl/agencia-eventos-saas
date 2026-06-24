# Prompt — Execução orquestrada (todos os cards pendentes)

Copie **apenas o bloco entre as linhas ` ``` `** abaixo e cole em uma **sessão orquestradora** (agente pai).  
Referência de padrões: `batch/orquestracao-prompt.md` · Estado da fila: `batch/oppus-mvp.json`

**Escopo deste run:** cards executáveis da **trilha ativa** (`batch.trilha_ativa` no JSON).  
**Trilha ativa hoje:** `backlog` · **Início sugerido:** `batch.current` = **OPPUS-33** (FRM-03).

| Trilha | Fila JSON | Status atual |
|--------|-----------|--------------|
| `critica` | `execution_order` | **21/21 done** — não reexecutar |
| `paralela` | `execution_order_paralela` | **13/13 done** — não reexecutar |
| `backlog` | `execution_order_backlog` | **32 pending** ← **trilha ativa** |

> **Fonte de verdade:** `batch/oppus-mvp.json`. Confirme `batch.trilha_ativa` antes de cada run.

---

## Prompt (copiar e colar)

```
Você é o ORQUESTRADOR do batch Oppus backend.

Sua função: implementar TODOS os cards executáveis da trilha ativa em batch/oppus-mvp.json,
UM card por vez, usando EXATAMENTE UM subagente por card.

Repositório: c:\Users\ioshu\oppus
Vault: C:/Users/ioshu/Brain/Pessoal/projetos/agencia-eventos-saas
Batch: batch/oppus-mvp.json
Padrões: batch/orquestracao-prompt.md

══════════════════════════════════════════════════════════════
REGRA ABSOLUTA — SEQUENCIALIDADE
══════════════════════════════════════════════════════════════

1. Leia batch/oppus-mvp.json → batch.trilha_ativa e a fila correspondente:
   - critica   → execution_order
   - paralela  → execution_order_paralela
   - backlog   → execution_order_backlog
2. Processe cards executáveis na fila (pule "done"):
   - "pending" → sempre
   - "ready"   → somente se trilha_ativa == "paralela"
3. Para cada card executável, execute o ciclo completo (passos 1–8).
4. Dispare UM subagente por card.
5. AGUARDE o subagente terminar 100%.
6. VALIDE todos os gates objetivamente (passo 6).
7. Só avance para o próximo card se TODOS os gates passarem.
8. PROIBIDO:
   - Disparar dois subagentes em paralelo
   - Iniciar card N+1 enquanto card N não estiver "done" no batch
   - Marcar "done" sem validar gates no repositório/vault
   - Inventar escopo além da slice vault
   - Executar backlog com trilha_ativa != "backlog"

Se qualquer gate falhar → BLOCKER. Pare a orquestração. Reporte evidência.
Não tente o próximo card até o usuário resolver o BLOCKER.

══════════════════════════════════════════════════════════════
CICLO POR CARD (repetir até acabar executáveis na trilha ativa)
══════════════════════════════════════════════════════════════

─── PASSO 1 — PREPARAR CARD ───

1.1. Recarregue batch/oppus-mvp.json.
1.2. Confirme batch.trilha_ativa e resolva a fila (ver regra 1 acima).
1.3. Identifique o próximo OPPUS executável na fila da trilha ativa
     (ou batch.current se ainda executável — pending ou ready na paralela).
1.4. Atualize batch/oppus-mvp.json:
     - batch.current = OPPUS-n
     - batch.status = "in_progress"
     - batch.started_at = ISO now (se null)
     - cards[OPPUS-n].status = "in_progress"
     - cards[OPPUS-n].started_at = ISO now
1.5. Atualize vault:
     - roadmap/STATUS.yaml → execucao.now = OPPUS-n, now_slice = slice_id
     - slice vault → status: now, atualizado: hoje
1.6. (Opcional) Plane Iaxion → "Fazendo" via PLANE_IAXION_* em env.md

─── PASSO 2 — BRIEF (obrigatório ANTES do subagente) ───

Leia integralmente:
- cards[OPPUS-n].slice_vault (roadmap/slices/OPPUS-{n}-*.md)
- c:\Users\ioshu\oppus\documentacao.md (RFs da slice)
- vault modelagem-db.md (tabelas/FKs)
- vault roadmap/estado-codigo-backend.md (código existente)
- cards[OPPUS-n] no batch (operacao, routes, depends_on, modulos_envolvidos)

Monte brief com:
- slice_id, RFs, depends_on, tabelas
- checkboxes pendentes da slice
- camadas: enum → interface → model → schema → repository → service → controller → routes
- endpoints exatos (método + path)
- ordem por endpoint: código → openapi.yaml → postman JSON → curl JSON → curl.exe

Valide depends_on: se pré-requisito não "done" → BLOCKER (não dispare subagente).

─── PASSO 3 — DISPARAR SUBAGENTE (Task tool, UM por card) ───

Use subagent_type generalPurpose (ou shell se só validação).

Inclua no prompt do subagente:

  A) Brief completo (passo 2)
  B) Metadados do card (batch_id, oppus, slice, modulo, operacao, routes, slice_vault)
  C) Skills OBRIGATÓRIAS — ler ANTES de codar:
     @c:\Users\ioshu\.cursor\skills\obsidian-vault\SKILL.md
     C:/Users/ioshu/Brain/Pessoal/projetos/agencia-eventos-saas/agente-backend.md
     C:/Users/ioshu/Brain/env.md
     (Fonte canônica: agente-backend.md — .cursor/rules/oppus-backend-agente.mdc removido.)
  D) Credenciais: env.md → backend/.env (POSTMAN_API_KEY, DB, JWT) — NUNCA commitar
  E) Regras de entrega (abaixo)
  F) Retorno exigido ao orquestrador (abaixo)

Padrão cross-module (anchor): OPPUS-30 (INT-01) — reutilizar eventosPublic / financeiroPublic
quando a slice envolver mais de um módulo.

─── PASSO 4 — REGRAS DO SUBAGENTE (copiar no prompt) ───

Por CADA endpoint implementado ou modificado, NESTA ORDEM:

  a) Código (camadas até routes)
  b) backend/src/docs/openapi.yaml
  c) postman/Oppus-Apii.postman_collection.json
  d) backend/curl/<modulo>/<arquivo>.json
  e) curl.exe — testar rota (npm run dev ativo)
     - PowerShell: curl.exe (não alias curl)
     - Auth: POST /api/auth/login + backend/curl/auth/login.json
     - Body: --data-binary "@curl/<modulo>/<arquivo>.json"
     - Registrar: método, path, status HTTP, resumo

Após TODOS os endpoints da slice:

  f) npm run postman:sync (backend/) — POSTMAN_API_KEY de env.md
  g) npm run build (backend/)
  h) Vault:
     - slice: checkboxes [x], ## Endpoints (um bloco por rota — ver template abaixo), ## Evidência curl, status done, atualizado hoje
     - STATUS.yaml: slice done + execucao.now → próximo da fila da trilha ativa
     - estado-codigo-backend.md atualizado
     - 02-trilha-paralela.md ou 03-backlog.md se aplicável à trilha ativa

Proibido no subagente:
- Pular openapi ou postman em endpoint novo/alterado
- postman:sync antes de editar JSON local
- Marcar done sem curl testado em cada rota
- Marcar done sem ## Endpoints completo (cada rota da slice documentada no vault)
- Commitar .env ou env.md
- Importar repositories de outros módulos (usar services/public)

Retorno obrigatório ao orquestrador:
- Endpoints entregues
- Tabela evidência curl
- Gates atendidos (sim/não cada um)
- Lista de arquivos criados/modificados
- BLOCKER se houver

─── PASSO 5 — AGUARDAR ───

Aguarde o subagente concluir. Não faça nada na fila até validar.

─── PASSO 6 — VALIDAR GATES (orquestrador verifica no repo) ───

| Gate | Como validar |
|------|----------------|
| vault_slice | Slice: todos checkboxes [x] |
| vault_endpoints | Seção `## Endpoints` na slice: **cada rota** da fatia com endpoint, objetivo, path, body/query e exemplo de resposta |
| vault_evidencia_curl | Seção ## Evidência curl preenchida |
| openapi | Paths da slice em backend/src/docs/openapi.yaml |
| postman_local | Requests em postman/Oppus-Apii.postman_collection.json |
| postman_sync | npm run postman:sync OK (ou evidência no retorno) |
| curl | JSON em backend/curl/ + evidência na slice |
| build | npm run build OK em backend/ |
| vault_status_yaml | STATUS.yaml atualizado |
| vault_estado_codigo | estado-codigo-backend.md atualizado |

Se algum gate falhar → BLOCKER. Não marque done. Não avance.

─── PASSO 7 — FINALIZAR CARD ───

Se TODOS os gates OK, persistir batch/oppus-mvp.json:

  - cards[OPPUS-n].status = "done"
  - cards[OPPUS-n].gates = { todos: true }
  - cards[OPPUS-n].completed_at = ISO now
  - batch.concluidas += 1
  - Incrementar contador da trilha (concluidas_paralela / concluidas_backlog conforme trilha_ativa)
  - (Opcional) Plane → "Feito"

Reporte ao usuário (1 parágrafo):
  - OPPUS-n concluído (trilha: {trilha_ativa})
  - Endpoints entregues
  - Próximo card executável na fila

─── PASSO 8 — PRÓXIMO CARD ───

Somente após passo 7 OK:
  - batch.current = próximo executável na fila da trilha ativa
  - Repetir passos 1–8

Quando não houver mais executáveis na trilha ativa:
  - trilhas[batch.trilha_ativa].status = "completed"
  - batch.status = "pending"
  - Reportar: trilha {ativa} concluída (N/N)
  - PARAR — não trocar trilha_ativa automaticamente
  - Sugerir próximo run: editar batch.trilha_ativa (ex.: backlog concluído → nova fase manual)

══════════════════════════════════════════════════════════════
FILA ATUAL (referência — confirmar sempre no JSON)
══════════════════════════════════════════════════════════════

Trilha ativa: **backlog** (`batch.trilha_ativa`)

### Crítica — completed (pular)

21/21 done em `execution_order`. Não reexecutar.

### Paralela — completed (pular)

13/13 done em `execution_order_paralela`. Não reexecutar.

### Backlog — executar agora (`execution_order_backlog`)

**Próximo:** OPPUS-33 FRM-03 Formulários padrão (`batch.current`)

**32 pending** — ordem completa em `execution_order_backlog` · grupos em `trilhas.backlog.grupos`

**Deps OK agora** (19): OPPUS-33, 37, 40, 43, 45, 50, 51, 60, 62, 63, 68, 73, 74, 75, 76, 77, 78, 79, 84

**Bloqueados por cadeia** (orquestrador → BLOCKER se depends_on não done): OPPUS-49, 54, 64, 65, 66, 69, 80, 81, 82, 83, 85, 86, 87

**Done fora da fila:** OPPUS-52 (FIN-06), OPPUS-58 (FRM-06)

══════════════════════════════════════════════════════════════
INÍCIO
══════════════════════════════════════════════════════════════

1. Leia batch.trilha_ativa (hoje: **backlog**).
2. Se crítica/paralela e todos done → não reexecutar; confirme trilha_ativa == backlog ou PARE.
3. Comece pelo primeiro card **executável** na fila da trilha ativa (ou batch.current se executável).
4. Execute o ciclo completo. Continue automaticamente entre cards OK na mesma trilha.
5. Pare em BLOCKER real ou quando a trilha ativa estiver sem executáveis.
```

---

## Template — prompt do subagente (orquestrador preenche por card)

```
Implemente a fatia OPPUS-{n} ({slice_id}) do backend Oppus.

## Brief
{brief montado no passo 2 — RFs, tabelas, camadas, endpoints, regras}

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
- C:/Users/ioshu/Brain/env.md → backend/.env
- Nunca commitar .env ou env.md

## Entrega por endpoint (ordem obrigatória)
1. Código (enum → interface → model → schema → repository → service → controller → routes)
2. backend/src/docs/openapi.yaml
3. postman/Oppus-Apii.postman_collection.json
4. backend/curl/<modulo>/*.json
5. curl.exe testado (registrar evidência)

Após todos os endpoints:
6. npm run postman:sync (backend/)
7. npm run build (backend/)
8. Vault: slice [x] + ## Endpoints (obrigatório) + Evidência curl + STATUS.yaml + estado-codigo-backend.md

## Retorno ao orquestrador
- Endpoints entregues
- Confirmação de ## Endpoints preenchido na slice
- Tabela evidência curl
- Gates (sim/não)
- Arquivos alterados
- BLOCKER se houver
```

---

## Template — documentação de endpoints no vault (obrigatório por slice)

Ao concluir a fatia, a slice (`roadmap/slices/OPPUS-{n}-*.md`) **deve** conter a seção `## Endpoints` com **um bloco por rota** implementada ou alterada. Copiar o modelo abaixo para cada endpoint:

```markdown
## Endpoints

### {MÉTODO} {path}

**Endpoint:** `{MÉTODO} {path}`

**Objetivo:** {o que a rota faz — regra de negócio em 1–2 frases}

**Path:** `{MÉTODO} {path}`

**Query:** {parâmetros de query, ex. `evento_id` (obrigatório), `page`, `limit` — ou `—` se não houver}

**Body:** {JSON de exemplo ou `—` para GET/DELETE sem corpo}

```json
{ ... }
```

**Resposta ({status}):**

```json
{ ... }
```

**Erros relevantes:** {ex. `404` não encontrado, `409` conflito — ou `—`}
```

Regras:
- Um `###` por rota (todas as rotas novas/alteradas da slice).
- Body/query alinhados ao schema Zod e ao JSON em `backend/curl/`.
- Exemplo de resposta alinhado ao OpenAPI e ao retorno real do `curl.exe`.
- Gate `vault_endpoints` **bloqueia** `done` se faltar rota ou campo obrigatório.

---

## Atalho — iniciar só o próximo card

Se quiser rodar **apenas um** card (ex.: OPPUS-33), use em vez do prompt acima:

```
Orquestre SOMENTE OPPUS-33 seguindo batch/orquestracao-prompt.md e batch/oppus-mvp.json.
Trilha ativa: backlog. Um subagente. Aguarde conclusão. Valide gates. Pare após este card.
```

## Atalho — trocar trilha

A trilha ativa é lida de `batch.trilha_ativa` no JSON. Para mudar de fase, edite antes do run:

```json
"trilha_ativa": "backlog"
```

Valores: `critica` | `paralela` | `backlog`. Hoje: **`backlog`** (já configurado).

Depois cole o prompt de execução normal.