> **DEPRECADO** � Nao editar. Fonte unica: vault Obsidian `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\`
# Checklist — Módulo `users`

**Pasta:** `backend/src/modules/users/`  
**RFs:** RF051–054, RF054a–d, RF012 (login membro), parte de RF070–072  
**Tabelas:** `users`, `usuarios_admin`, `membros`, `cargos`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_activity_log`, `user_checklist_diario`

> USR-00 e USR-01 concluídos. Login admin/membro via email, username ou CPF. Cliente/fornecedor (CPF/CNPJ) aguarda módulos CLI/FOR.

---

### USR-00 — Models e interfaces ACL (estado atual)

**Depende:** TX-00

- [x] `*_interface.ts` — cargo, membro, permission, role, role_permission, user, usuario_admin, user_role, activity_log, checklist_diario
- [x] `*_model.ts` — 10 entidades + `models/index.ts` alinhados à modelagem
- [x] associações Sequelize entre models (`associateUsersModels()`)
- [x] `enum/` — `user_tipo`, `membro_tipo`, `pix_tipo` + barrel
- [x] seed mínimo: permissions + role admin + usuário admin dev (`seed_users_acl.ts`)
- [x] models `user_activity_log`, `user_checklist_diario`

---

### USR-01 — Autenticação JWT e login multi-identificador

**RFs:** RF054, RF054c, RF054d, RF012 | **Depende:** USR-00, TX-00

- [x] `shared/types/auth_types.ts` — payload JWT ✅
- [x] `shared/middlewares/authenticate_middleware.ts` — valida Bearer JWT ✅
- [x] `auth_interface.ts` — resultado login, identificadores
- [x] `auth_schema.ts` — `login_schema` (login + senha)
- [x] `auth_repository.ts` — resolver usuário: email → username → CPF → CNPJ (perfil)
- [x] `auth_service.ts` — bcrypt, JWT, validar `users.ativo` + perfil `.ativo`
- [x] `auth_controller.ts`
- [x] `auth_routes.ts` — `POST /api/auth/login`
- [x] `shared/utils/normalize_login.ts` — normalizar CPF/CNPJ/email/username
- [x] `users_public.ts` — exporta `AuthService`, tipos públicos
- [ ] `POST /api/auth/refresh` (futuro)
- [ ] testes automatizados: login por cada identificador

---

### USR-02 — CRUD usuário base (`users`)

**RFs:** RF051 | **Depende:** USR-01

- [x] `user_schema.ts` — create/update/list (tipo, email, username, senha)
- [x] `user_repository.ts`
- [x] `user_service.ts` — unicidade email/username, hash senha
- [x] `user_controller.ts`
- [x] `user_routes.ts` — CRUD admin `/api/users` + JWT + ACL
- [ ] testes automatizados

---

### USR-03 — Usuários admin (`usuarios_admin`)

**RFs:** RF051, RF052 | **Depende:** USR-02

- [x] `usuario_admin_interface.ts` — revisar/alinhar com model
- [x] `usuario_admin_schema.ts`
- [x] `usuario_admin_repository.ts`
- [x] `usuario_admin_service.ts` — vincular `users` ADMIN + cargo
- [x] `usuario_admin_controller.ts`
- [x] `usuario_admin_routes.ts` — `/api/users/admins` + JWT + ACL
- [ ] testes automatizados

---

### USR-04 — Cargos

**RFs:** RF052 | **Tabelas:** `cargos` | **Depende:** USR-00

- [x] `cargo_schema.ts`
- [x] `cargo_repository.ts`
- [x] `cargo_service.ts` — unicidade nome; bloqueio delete se admin vinculado
- [x] `cargo_controller.ts`
- [x] `cargo_routes.ts` — `/api/users/cargos` + JWT + ACL
- [ ] testes automatizados

---

### USR-05 — Roles, permissions e ACL

**RFs:** RF053 | **Tabelas:** `roles`, `permissions`, `role_permissions`, `user_roles` | **Depende:** USR-02

- [x] `role_interface.ts`, `permission_interface.ts` — revisar
- [x] `role_schema.ts`, `permission_schema.ts`, `assign_role_schema.ts`
- [x] `role_repository.ts`, `permission_repository.ts`
- [x] `role_service.ts` — vincular permissions ↔ roles ↔ users
- [x] `role_controller.ts`, `permission_controller.ts`
- [x] `role_routes.ts`, `permission_routes.ts`
- [x] `shared/middlewares/authorize_middleware.ts` — `authorize('recurso:acao')`
- [x] aplicar ACL nas rotas admin existentes (`/api/enderecos`)
- [ ] testes automatizados

---

### USR-06 — Log de atividades

**RFs:** RF054a | **Tabelas:** `user_activity_log` | **Depende:** USR-01

- [x] `user_activity_log_interface.ts`
- [x] `user_activity_log_model.ts`
- [x] `user_activity_log_repository.ts`
- [x] `user_activity_log_service.ts` — registrar ações relevantes
- [x] `user_activity_log_controller.ts`
- [x] `user_activity_log_routes.ts` — consulta admin
- [x] hook/helper chamado por controllers críticos

---

### USR-07 — Checklist diário pessoal (admin)

**RFs:** RF054b | **Tabelas:** `user_checklist_diario` | **Depende:** USR-01

> Distinto do checklist de **evento** (`modules/checklist`).

- [x] `user_checklist_diario_interface.ts`
- [x] `user_checklist_diario_model.ts`
- [x] `user_checklist_diario_schema.ts`
- [x] `user_checklist_diario_repository.ts`
- [x] `user_checklist_diario_service.ts`
- [x] `user_checklist_diario_controller.ts`
- [x] `user_checklist_diario_routes.ts`

---

### USR-08 — Vincular `users` ao perfil de domínio

**RFs:** RF051, RF001c, RF040b | **Depende:** USR-02, CLI-01, FOR-01, EQU-01

- [ ] `vincular_perfil_interface.ts`
- [ ] `vincular_perfil_service.ts` — preencher `user_id` em cliente/fornecedor/membro/representante
- [ ] endpoints em módulos de perfil ou `user_routes.ts` — `PATCH /api/users/:id/vincular-perfil`
- [ ] alinhar `users.ativo` com perfil na aprovação (RF072)

---

### USR-09 — Exportar API pública do módulo

- [ ] `users_public.ts` — exportar `AuthService`, `UserService`, `AuthorizeMiddleware` para outros módulos
