> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `notificacoes`

**Pasta:** `backend/src/modules/notificacoes/`  
**RFs:** alertas operacionais/financeiros (doc escopo), integração Evolution  
**Tabelas:** conforme necessidade (fila/log opcional; pode usar apenas cron + envio)

---

### NTF-01 — Integração Evolution (WhatsApp)

**RFs:** RF068 (config) | **Depende:** CFG-03, TX-00

- [ ] `evolution_interface.ts` em `shared/integrations/evolution/` ou módulo
- [ ] `evolution_client.ts` — axios para Evolution API
- [ ] `whatsapp_service.ts` — enviar mensagem template
- [ ] config via `integracao_config` (CFG-03)
- [ ] testes mock HTTP

---

### NTF-02 — Alertas operacionais

**Depende:** EQU-05, EQU-04, CHK-01

- [ ] `alerta_operacional_interface.ts`
- [ ] `alerta_operacional_service.ts` — pendências ponto, diárias, checklist
- [ ] `alerta_operacional_cron.ts` em `modules/notificacoes/cron/`
- [ ] disparo via `whatsapp_service.ts` quando configurado

---

### NTF-03 — Alertas financeiros

**Depende:** FIN-01

- [ ] `alerta_financeiro_interface.ts`
- [ ] `alerta_financeiro_service.ts` — parcelas a vencer, saldo devedor
- [ ] `alerta_financeiro_cron.ts`
- [ ] testes regras de disparo

---

### NTF-04 — Orquestração cron

**Depende:** NTF-02, NTF-03

- [ ] `notificacoes_cron.ts` — registrar jobs `node-cron` no `server.ts`
- [ ] logs de execução
- [ ] `notificacoes_routes.ts` — opcional: health/trigger manual admin
