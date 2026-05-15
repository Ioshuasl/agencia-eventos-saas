Aqui está a documentação **focada exclusivamente na modelagem do banco**, organizada por domínios, limpa e pronta para uso técnico.

---

# 📄 Modelagem de Banco de Dados

## Sistema de Gestão de Eventos

---

# 🔐 1. Usuários / ACL

> **Módulo backend:** `backend/src/modules/users` — CRUD de usuários, autenticação (login/JWT), cargos, roles e permissions.

### **users**

* id (PK)
* email
* senha_hash
* tipo (ADMIN | MEMBRO)
* ativo
* created_at

---

### **usuarios_admin**

* id (PK)
* user_id (FK → users.id, UNIQUE)
* nome
* cpf
* telefone
* cargo_id (FK → cargos.id)

---

### **membros**

* id (PK)
* user_id (FK → users.id, UNIQUE)
* nome
* cpf
* telefone
* tipo (freelancer | fixo)
* funcao_padrao_id (FK → funcoes.id)
* observacoes

---

### **cargos**

* id (PK)
* nome

---

### **roles**

* id (PK)
* nome

### **permissions**

* id (PK)
* nome

### **role_permissions**

* role_id (FK → roles.id)
* permission_id (FK → permissions.id)

### **user_roles**

* user_id (FK → users.id)
* role_id (FK → roles.id)

---

# 🧾 2. Clientes e Orçamentos

### **clientes_pf**

* id (PK)
* nome
* cpf (UNIQUE)
* telefone
* email

---

### **clientes_pj**

* id (PK)
* razao_social
* nome_fantasia
* cnpj (UNIQUE)
* telefone
* email

---

### **clientes_pj_representantes**

* id (PK)
* cliente_pj_id (FK → clientes_pj.id)
* nome
* cpf
* telefone
* email
* cargo
* principal (boolean)

---

### **orcamentos**

* id (PK)
* cliente_tipo (PF | PJ)
* cliente_pf_id (FK → clientes_pf.id, nullable)
* cliente_pj_id (FK → clientes_pj.id, nullable)
* nome_evento
* descricao
* valor_total
* status
* versao
* aprovado_em

---

### **orcamento_itens**

* id (PK)
* orcamento_id (FK → orcamentos.id)
* descricao
* quantidade
* valor_unitario

---

# 🎉 3. Eventos

### **eventos**

* id (PK)
* orcamento_id (FK → orcamentos.id)
* nome
* descricao
* data_inicio
* data_fim
* status

---

### **evento_status_log**

* id (PK)
* evento_id (FK → eventos.id)
* status
* changed_at

---

# 👥 4. Equipe / Diárias / Ponto

### **funcoes**

* id (PK)
* nome
* descricao

---

### **evento_membros**

* id (PK)
* evento_id (FK → eventos.id)
* membro_id (FK → membros.id)
* funcao_id (FK → funcoes.id)
* valor_diaria_base
* status

---

### **diarias**

* id (PK)
* evento_membro_id (FK → evento_membros.id)
* data
* hora_inicio
* hora_fim
* valor
* tipo_pagamento (hora | diaria)

---

### **pontos**

* id (PK)
* diaria_id (FK → diarias.id)
* tipo (entrada | intervalo_inicio | intervalo_fim | saida)
* data_hora
* foto_url
* status_validacao

---

# 🧩 5. Formulários Dinâmicos

### **form_templates**

* id (PK)
* nome
* tipo
* ativo

---

### **form_fields**

* id (PK)
* template_id (FK → form_templates.id)
* label
* tipo
* obrigatorio
* ordem

---

### **form_versions**

* id (PK)
* template_id (FK → form_templates.id)
* versao
* criado_em

---

### **form_version_fields**

* id (PK)
* form_version_id (FK → form_versions.id)
* label
* tipo
* obrigatorio
* ordem

---

### **form_responses**

* id (PK)
* form_version_id (FK → form_versions.id)
* evento_id (FK → eventos.id)
* diaria_id (FK → diarias.id)
* ponto_id (FK → pontos.id)
* user_id (FK → users.id)
* enviado_em

---

### **form_response_items**

* id (PK)
* response_id (FK → form_responses.id)
* field_id (FK → form_version_fields.id)
* valor_texto
* valor_numero
* valor_data
* valor_booleano
* valor_imagem_url

---

# 💰 6. Financeiro (extra)

### **receitas**

* id (PK)
* evento_id (FK → eventos.id)
* valor_total
* status

---

### **receita_parcelas**

* id (PK)
* receita_id (FK → receitas.id)
* valor
* vencimento
* status

---

### **despesas**

* id (PK)
* evento_id (FK → eventos.id)
* tipo (fornecedor | equipe | recorrente)
* descricao
* valor
* status

---

### **pagamentos_membros**

* id (PK)
* membro_id (FK → membros.id)
* evento_id (FK → eventos.id)
* valor_total
* valor_pago
* saldo

---

### **despesas_recorrentes**

* id (PK)
* descricao
* valor
* periodicidade

---

### **fornecedores**

* id (PK)
* nome
* cnpj
* telefone
* email

---

### **evento_fornecedores**

* id (PK)
* evento_id (FK → eventos.id)
* fornecedor_id (FK → fornecedores.id)
* descricao
* custo

---

# ✅ 7. Produtividade / Checklist

### **checklists**

* id (PK)
* evento_id (FK → eventos.id)
* nome

---

### **checklist_items**

* id (PK)
* checklist_id (FK → checklists.id)
* descricao
* concluido
* concluido_por (FK → users.id)
* concluido_em

---

# 🔗 Observações Gerais de Modelagem

* Todas as chaves primárias são `id (PK)`
* Todas as relações são feitas via **foreign keys (FK)**
* Campos `UNIQUE` aplicados para:

  * cpf (clientes_pf)
  * cnpj (clientes_pj)
  * user_id em membros e usuarios_admin
* Campos opcionais são marcados como `nullable`
* Formulários utilizam estrutura **normalizada (sem JSON)** para performance e auditoria
* `users` é a entidade central para autenticação; no código, o domínio **Usuários / ACL** corresponde ao módulo `users` (não confundir com middleware de autenticação em `shared/middlewares`)
* `pontos` é a entidade central da operação (ligando diária, formulário e evidência)
* Todas as tabelas precisam de timestamps