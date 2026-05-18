# Checklist — Módulo `users`

**Pasta:** `backend/src/modules/users/`  
**RFs:** RF051–054, RF054a–d, RF012 (login membro), parte de RF070–072  
**Tabelas:** `users`, `usuarios_admin`, `membros`, `cargos`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_activity_log`, `user_checklist_diario`

> Models/interfaces ACL já existem — camadas HTTP e `sync` pendentes.

---

### USR-00 — Models e interfaces ACL (estado atual)

**Depende:** TX-00

- [~] `*_interface.ts` — cargo, membro, permission, role, role_permission, user, usuario_admin, user_role
- [~] `*_model.ts` — mesmas entidades + `models/index.ts` (tabelas via `sequelize.sync()`)
- [ ] associações Sequelize entre models
- [ ] seed mínimo: permissions + roles admin

---

### USR-01 — Autenticação JWT e login multi-identificador

**RFs:** RF054, RF054c, RF054d, RF012 | **Depende:** USR-00, TX-00

- [ ] `auth_interface.ts` — payload JWT, resultado login, identificadores
- [ ] `auth_schema.ts` — `login_schema` (email | username | cpf | cnpj + senha)
- [ ] `auth_repository.ts` — resolver usuário: email → username → CPF → CNPJ (perfil)
- [ ] `auth_service.ts` — bcrypt, JWT, validar `users.ativo` + perfil `.ativo`
- [ ] `auth_controller.ts`
- [ ] `auth_routes.ts` — `POST /api/auth/login`, `POST /api/auth/refresh` (se aplicável)
- [ ] `shared/utils/normalize_login.ts` — normalizar CPF/CNPJ/email
- [ ] testes: login por cada identificador

---

### USR-02 — CRUD usuário base (`users`)

**RFs:** RF051 | **Depende:** USR-01

- [ ] `user_schema.ts` — create/update (tipo, email, username, senha)
- [ ] `user_repository.ts`
- [ ] `user_service.ts` — unicidade email/username, hash senha
- [ ] `user_controller.ts`
- [ ] `user_routes.ts` — CRUD admin `/api/users`
- [ ] testes

---

### USR-03 — Usuários admin (`usuarios_admin`)

**RFs:** RF051, RF052 | **Depende:** USR-02

- [ ] `usuario_admin_interface.ts` — revisar/alinhar com model
- [ ] `usuario_admin_schema.ts`
- [ ] `usuario_admin_repository.ts`
- [ ] `usuario_admin_service.ts` — vincular `users` ADMIN + cargo
- [ ] `usuario_admin_controller.ts`
- [ ] `usuario_admin_routes.ts`
- [ ] testes

---

### USR-04 — Cargos

**RFs:** RF052 | **Tabelas:** `cargos` | **Depende:** USR-00

- [ ] `cargo_schema.ts`
- [ ] `cargo_repository.ts`
- [ ] `cargo_service.ts`
- [ ] `cargo_controller.ts`
- [ ] `cargo_routes.ts` — `/api/users/cargos`

---

### USR-05 — Roles, permissions e ACL

**RFs:** RF053 | **Tabelas:** `roles`, `permissions`, `role_permissions`, `user_roles` | **Depende:** USR-02

- [ ] `role_interface.ts`, `permission_interface.ts` — revisar
- [ ] `role_schema.ts`, `permission_schema.ts`, `assign_role_schema.ts`
- [ ] `role_repository.ts`, `permission_repository.ts`
- [ ] `role_service.ts` — vincular permissions ↔ roles ↔ users
- [ ] `role_controller.ts`, `permission_controller.ts`
- [ ] `role_routes.ts`, `permission_routes.ts`
- [ ] `shared/middlewares/authorize_middleware.ts` — `authorize('recurso:acao')`
- [ ] aplicar ACL nas rotas admin existentes
- [ ] testes ACL

---

### USR-06 — Log de atividades

**RFs:** RF054a | **Tabelas:** `user_activity_log` | **Depende:** USR-01

- [ ] `user_activity_log_interface.ts`
- [ ] `user_activity_log_model.ts`
- [ ] `user_activity_log_repository.ts`
- [ ] `user_activity_log_service.ts` — registrar ações relevantes
- [ ] `user_activity_log_controller.ts`
- [ ] `user_activity_log_routes.ts` — consulta admin
- [ ] hook/helper chamado por controllers críticos

---

### USR-07 — Checklist diário pessoal (admin)

**RFs:** RF054b | **Tabelas:** `user_checklist_diario` | **Depende:** USR-01

> Distinto do checklist de **evento** (`modules/checklist`).

- [ ] `user_checklist_diario_interface.ts`
- [ ] `user_checklist_diario_model.ts`
- [ ] `user_checklist_diario_schema.ts`
- [ ] `user_checklist_diario_repository.ts`
- [ ] `user_checklist_diario_service.ts`
- [ ] `user_checklist_diario_controller.ts`
- [ ] `user_checklist_diario_routes.ts`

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
