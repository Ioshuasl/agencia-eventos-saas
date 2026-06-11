> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Portais (implementação futura)

**Status:** `[—]` — não entrar na fila ativa até concluir Fase 3–5 do backend admin.

**RFs:** RF073–RF082  
**Pré-requisitos:** USR-01, CLI-01, FOR-01, CFG-02 (`portal_*_habilitado`), ACL por escopo de perfil

---

### PRT-01 — Middleware de escopo CLIENTE / FORNECEDOR

**RFs:** RF081, RF082

- [ ] `portal_scope_interface.ts`
- [ ] `portal_scope_middleware.ts` — isolar `cliente_id` / `fornecedor_id`
- [ ] validar `users.ativo` + perfil `.ativo`
- [ ] testes negação de acesso cruzado

---

### PRT-02 — Portal do cliente (somente leitura v1)

**RFs:** RF073–RF077 | **Depende:** PRT-01, CLI, ORC, EVT, FIN

- [ ] `portal_cliente_interface.ts`
- [ ] `portal_cliente_schema.ts`
- [ ] `portal_cliente_service.ts` — orçamentos, eventos, parcelas do vínculo
- [ ] `portal_cliente_controller.ts`
- [ ] `portal_cliente_routes.ts` — prefixo `/api/portal/cliente`
- [ ] representante PJ: escopo `cliente_id` da PJ

---

### PRT-03 — Portal do fornecedor (somente leitura v1)

**RFs:** RF078–RF080 | **Depende:** PRT-01, FOR, EVT

- [ ] `portal_fornecedor_interface.ts`
- [ ] `portal_fornecedor_schema.ts`
- [ ] `portal_fornecedor_service.ts` — eventos alocados, rotas, custos, avaliações
- [ ] `portal_fornecedor_controller.ts`
- [ ] `portal_fornecedor_routes.ts` — prefixo `/api/portal/fornecedor`

---

### PRT-04 — Habilitação por config

**RFs:** RF069b | **Depende:** CFG-02

- [ ] retornar 403 se portal desabilitado em `empresa_config`
- [ ] testes flag desligada
