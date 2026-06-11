> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `equipe`

**Pasta:** `backend/src/modules/equipe/`  
**RFs:** RF009–RF017, RF011a–g, RF011e–e1, RF058–061  
**Tabelas:** `funcoes`, `diarias`, `pontos`, `membro_fotos` (+ perfil `membros` em `users/models` hoje — avaliar mover model para `equipe` ou manter import)

> Model `membro_model.ts` está em `users` — na implementação, repository/service ficam em `equipe` consumindo o model ou migrar model para `equipe`.

---

### EQU-01 — CRUD membro da equipe

**RFs:** RF009, RF011a–d, RF011b, RF011c | **Depende:** USR-02, TX-01, EQU-02

- [ ] alinhar `membro_model.ts` (Pix, tags, inativação) — tabela via `sync`
- [ ] `membro_interface.ts` (módulo equipe)
- [ ] `membro_schema.ts`
- [ ] `membro_repository.ts`
- [ ] `membro_service.ts` — CRUD, inativar, tags, dados bancários
- [ ] `membro_controller.ts`
- [ ] `membro_routes.ts` — `/api/equipe/membros`
- [ ] testes

---

### EQU-02 — Funções (promotora, supervisor, …)

**RFs:** RF010 | **Tabelas:** `funcoes` | **Depende:** TX-00

- [ ] `funcao_interface.ts`
- [ ] `funcao_model.ts`
- [ ] `funcao_schema.ts`
- [ ] `funcao_repository.ts`
- [ ] `funcao_service.ts`
- [ ] `funcao_controller.ts`
- [ ] `funcao_routes.ts` — `/api/equipe/funcoes`

---

### EQU-03 — Auto-cadastro membro e fotos promotora

**RFs:** RF011e, RF011e1, RF011f, RF011g, RF058 (criar conta) | **Depende:** TX-02, EQU-01, storage S3

- [ ] `membro_foto_interface.ts`
- [ ] `membro_foto_model.ts` — `membro_fotos`
- [ ] `upload_membro_foto_schema.ts`
- [ ] `membro_foto_repository.ts`
- [ ] `membro_foto_service.ts` — mín. 3 rosto + 3 corpo; S3 `membros/{id}/rosto|corpo-inteiro`; substituir/remover
- [ ] `membro_foto_controller.ts`
- [ ] `membro_foto_routes.ts`
- [ ] `membro_autocadastro_service.ts` — bloquear conclusão sem fotos (promotora)
- [ ] testes validação mínimos

---

### EQU-04 — Diárias

**RFs:** RF011, RF058 | **Tabelas:** `diarias` | **Depende:** EVT-05, EQU-01

- [ ] `diaria_interface.ts`
- [ ] `diaria_model.ts`
- [ ] `diaria_schema.ts` — data, horários, intervalos, valor, tipo pagamento
- [ ] `diaria_repository.ts`
- [ ] `diaria_service.ts`
- [ ] `diaria_controller.ts`
- [ ] `diaria_routes.ts` — `/api/equipe/diarias`, agenda membro
- [ ] `GET /api/equipe/membros/:id/agenda`
- [ ] testes

---

### EQU-05 — Controle de ponto

**RFs:** RF012–RF017, RF059 | **Tabelas:** `pontos` | **Depende:** EQU-04, FRM-04, storage S3

- [ ] `ponto_interface.ts`
- [ ] `ponto_model.ts`
- [ ] `registrar_ponto_schema.ts` — entrada, intervalo, saída
- [ ] `ponto_repository.ts`
- [ ] `ponto_service.ts` — sequência RF016; foto obrigatória entrada/saída; vínculo formulário
- [ ] `ponto_controller.ts` — multer foto
- [ ] `ponto_routes.ts` — `/api/equipe/pontos`
- [ ] testes sequência e evidências

---

### EQU-06 — Histórico de pontos e diárias do membro

**RFs:** RF017, RF011d | **Depende:** EQU-04, EQU-05

- [ ] `membro_historico_interface.ts`
- [ ] `membro_historico_service.ts`
- [ ] `membro_historico_controller.ts`
- [ ] `GET /api/equipe/membros/:id/historico`

---

### EQU-07 — Despesas e reembolso em campo (membro)

**RFs:** RF061 | **Depende:** FIN-03, EQU-01

- [ ] `despesa_campo_interface.ts`
- [ ] `despesa_campo_schema.ts` — anexo comprovante
- [ ] `despesa_campo_service.ts` — delegar persistência a `FinanceiroService`
- [ ] `despesa_campo_controller.ts`
- [ ] rotas membro autenticado `/api/equipe/despesas`

---

### EQU-08 — App operacional (endpoints agregados)

**RFs:** RF058–RF060 | **Depende:** EQU-04, EQU-05, FRM-04

- [ ] `app_operacional_interface.ts`
- [ ] `app_operacional_service.ts` — agenda + diária ativa + formulários pendentes
- [ ] `app_operacional_controller.ts`
- [ ] `app_operacional_routes.ts` — prefixo `/api/equipe/app`

---

### EQU-09 — Pagamentos a membros (consulta)

**RFs:** RF048, RF049 | **Depende:** FIN-04, EVT-07

- [ ] endpoints leitura saldo devedor / pagamentos por membro-evento (via financeiro)
- [ ] `membro_pagamento_controller.ts` — proxy fino se necessário

---

### EQU-10 — Exportar API pública

- [ ] `equipe_public.ts` — `DiariaService`, `PontoService`, `MembroService`
