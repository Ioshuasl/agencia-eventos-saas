> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `checklist` (produtividade por evento)

**Pasta:** `backend/src/modules/checklist/`  
**RFs:** RF055–RF057  
**Tabelas:** `checklists`, `checklist_items`

> Não confundir com **checklist diário pessoal** do admin (`user_checklist_diario` em `users`).

---

### CHK-01 — CRUD checklist e itens por evento

**RFs:** RF055, RF057 | **Depende:** EVT-01, USR-02

- [ ] `checklist_interface.ts`, `checklist_item_interface.ts`
- [ ] `checklist_model.ts`, `checklist_item_model.ts`
- [ ] `checklist_schema.ts`, `checklist_item_schema.ts`
- [ ] `checklist_repository.ts`
- [ ] `checklist_service.ts` — vincular a `evento_id`
- [ ] `checklist_controller.ts`
- [ ] `checklist_routes.ts` — `/api/checklists`, itens aninhados
- [ ] testes

---

### CHK-02 — Conclusão de itens

**RFs:** RF056 | **Depende:** CHK-01

- [ ] `concluir_checklist_item_schema.ts`
- [ ] `checklist_service.ts` — marcar/desmarcar; registrar usuário e data
- [ ] `PATCH /api/checklists/items/:id/concluir`
- [ ] `PATCH /api/checklists/items/:id/reabrir`
- [ ] testes

---

### CHK-03 — Exportar API pública

- [ ] `checklist_public.ts` — `ChecklistService` para eventos e notificações
