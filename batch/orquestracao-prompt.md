# Prompt — Orquestração Oppus MVP Backend

Copie o bloco abaixo para o agente orquestrador (sessão pai).  
Batch: `batch/oppus-mvp.json`

---

## Prompt (orquestrador)

```
Orquestre o batch Oppus MVP backend definido em batch/oppus-mvp.json.

Repositório: c:\Users\ioshu\oppus
Vault: C:/Users/ioshu/Brain/Pessoal/projetos/oppus

Para cada OPPUS na execution_order com cards[OPPUS-n].status == "pending":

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
  @.cursor/rules/oppus-backend-agente.mdc
  C:/Users/ioshu/Brain/Pessoal/projetos/oppus/agente-backend.md
  C:/Users/ioshu/Brain/env.md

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
     - adicionar seção ## Evidência curl (tabela rota → HTTP → resultado)
     - status: done, atualizado: hoje
     - STATUS.yaml: slice done + execucao.now → próximo da execution_order
     - estado-codigo-backend.md atualizado

─── 5. AGUARDAR CONCLUSÃO ───

Aguarde o subagente terminar. Não avance na fila até validar gates.

─── 6. VALIDAR GATES OBJETIVOS ───

Para cards[OPPUS-n], verificar gates em batch/oppus-mvp.json:

| Gate | Critério |
|------|----------|
| vault_slice | Todos checkboxes [x] na slice |
| vault_evidencia_curl | Seção ## Evidência curl preenchida |
| openapi | Paths da slice presentes em backend/src/docs/openapi.yaml |
| postman_local | Requests em postman/Oppus-Apii.postman_collection.json |
| postman_sync | npm run postman:sync executado com sucesso |
| curl | JSON em backend/curl/ + cada rota testada com curl.exe |
| build | npm run build OK em backend/ |
| vault_status_yaml | STATUS.yaml atualizado |
| vault_estado_codigo | estado-codigo-backend.md atualizado |

Se depends_on não satisfeito → BLOCKER (não marcar done).

─── 7. FINALIZAR CARD ───

Se TODOS os gates OK:
  - cards[OPPUS-n].status = "done"
  - cards[OPPUS-n].gates = todos true
  - cards[OPPUS-n].completed_at = agora (ISO)
  - batch.concluidas += 1
  - Plane → "Feito" (se API disponível)
  - Persistir batch/oppus-mvp.json

Se algum gate falhar → BLOCKER. Parar orquestração. Reportar gate falho + evidência.

─── 8. PRÓXIMO CARD ───

Somente após passo 7 OK:
  - batch.current = próximo OPPUS pending na execution_order
  - Repetir do passo 1

Quando não houver mais pending:
  - batch.status = "done"
  - batch.completed_at = agora (ISO)

─── REGRAS GLOBAIS ───

- Um subagente por vez. Nunca paralelizar cards.
- Pular cards com status "done" na execution_order.
- Não inventar escopo além da slice.
- Não commitar .env, env.md, credenciais.
- Pare em BLOCKER real. Continue automaticamente entre cards OK.
- Em conflito: vault (agente-backend.md + slice) prevalece sobre código legado.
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
@.cursor/rules/oppus-backend-agente.mdc
C:/Users/ioshu/Brain/Pessoal/projetos/oppus/agente-backend.md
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
8. Atualizar slice vault + STATUS.yaml + estado-codigo-backend.md

## Proibido
- Pular openapi ou postman em endpoint novo/alterado
- Rodar postman:sync sem editar JSON local antes
- Marcar done sem curl.exe testado em cada rota
- Commitar .env ou env.md

Retorne ao orquestrador:
- Lista de endpoints entregues
- Tabela evidência curl
- Gates atendidos (sim/não)
- BLOCKER se houver
```

---

## Fila atual (referência rápida)

Próximo pending: **OPPUS-30** (INT-01 — anchor)

```
OPPUS-30 → 31 → 34 → 35 → 36 → 38 → 39 → 42 → 59 → 46 → 47 → 53 → 55 → 56
```

Done (pular): OPPUS-20, 21, 22, 26, 27, 28, 29
