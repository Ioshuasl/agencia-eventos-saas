> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `formularios`

**Pasta:** `backend/src/modules/formularios/`  
**RFs:** RF018–RF039, RF060  
**Tabelas:** `form_templates`, `form_fields`, `form_versions`, `form_version_fields`, `form_responses`, `form_response_items`

---

### FRM-01 — Templates e campos dinâmicos

**RFs:** RF018, RF024, RF025 | **Depende:** USR-02

- [ ] `form_template_interface.ts`, `form_field_interface.ts`
- [ ] `form_template_model.ts`, `form_field_model.ts`
- [ ] `create_form_template_schema.ts`, `form_field_schema.ts`
- [ ] `form_template_repository.ts`
- [ ] `form_template_service.ts` — tipos: texto, número, data, seleção, checkbox, imagem
- [ ] `form_template_controller.ts`
- [ ] `form_template_routes.ts` — `/api/formularios/templates`
- [ ] testes

---

### FRM-02 — Reuso, duplicação e instâncias

**RFs:** RF019, RF020, RF021 | **Depende:** FRM-01

- [ ] `duplicar_formulario_interface.ts`
- [ ] `form_template_service.ts` — duplicar, instanciar independente
- [ ] `POST /api/formularios/templates/:id/duplicar`
- [ ] `POST /api/formularios/templates/:id/instanciar`
- [ ] testes

---

### FRM-03 — Formulários padrão (entrada, saída, relatórios)

**RFs:** RF022, RF023 | **Depende:** FRM-01

- [ ] seed templates padrão
- [ ] `formulario_padrao_service.ts` — personalizar cópia
- [ ] rotas listar/personalizar padrões

---

### FRM-04 — Versionamento e associação a contexto

**RFs:** RF026–RF029 | **Tabelas:** `form_versions`, `form_version_fields` | **Depende:** FRM-01

- [ ] `form_version_interface.ts`
- [ ] `form_version_model.ts`, `form_version_field_model.ts`
- [ ] `form_version_schema.ts`
- [ ] `form_version_repository.ts`
- [ ] `form_version_service.ts` — imutabilidade após uso; associar a evento/diária/tipo ponto
- [ ] `form_version_controller.ts`
- [ ] rotas versionamento
- [ ] testes imutabilidade

---

### FRM-05 — Respostas de formulário

**RFs:** RF030–RF035, RF038, RF039, RF060 | **Tabelas:** `form_responses`, `form_response_items` | **Depende:** FRM-04, EQU-05

- [ ] `form_response_interface.ts`
- [ ] `form_response_model.ts`, `form_response_item_model.ts`
- [ ] `submit_form_response_schema.ts`
- [ ] `form_response_repository.ts`
- [ ] `form_response_service.ts` — enviar, auditoria, bloquear edição; vínculo ponto
- [ ] `form_response_controller.ts`
- [ ] `form_response_routes.ts`
- [ ] testes

---

### FRM-06 — Consultas e filtros de respostas

**RFs:** RF030–RF032, RF033–RF034, RF035 | **Depende:** FRM-05

- [ ] `list_form_responses_schema.ts`
- [ ] `form_response_query_service.ts` — por evento, membro, data, tipo; agrupar por diária
- [ ] `form_response_query_controller.ts`
- [ ] rotas GET filtros + resposta amigável (não JSON bruto)
- [ ] testes

---

### FRM-07 — Exportar API pública

- [ ] `formularios_public.ts` — `FormulariosService`, `FormResponseService` para equipe/eventos
