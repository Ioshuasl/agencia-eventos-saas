Aqui está a documentação **focada exclusivamente na modelagem do banco**, organizada por domínios, limpa e pronta para uso técnico.

---

# 📄 Modelagem de Banco de Dados

## Sistema de Gestão de Eventos

---

## Ambiente local — PostgreSQL (Docker)

Banco de **desenvolvimento/teste** alinhado a [`backend/.env.example`](backend/.env.example):

| Variável | Valor |
|----------|--------|
| Host | `localhost` |
| Porta | `5432` |
| Banco | `oppus` |
| Usuário | `postgres` |
| Senha | `postgres` |
| `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/oppus` |

### 1. Subir o container

**Linux / macOS / Git Bash:**

```bash
docker run -d \
  --name oppus-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=oppus \
  -p 5432:5432 \
  -v oppus_pgdata:/var/lib/postgresql/data \
  postgres:16-alpine
```

**Windows (PowerShell):**

```powershell
docker run -d `
  --name oppus-postgres `
  -e POSTGRES_USER=postgres `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=oppus `
  -p 5432:5432 `
  -v oppus_pgdata:/var/lib/postgresql/data `
  postgres:16-alpine
```

> Se a porta `5432` já estiver em uso, troque `-p 5432:5432` por `-p 5433:5432` e ajuste `DATABASE_URL` / `DB_PORT` no `.env`.

### 2. Configurar o backend

```bash
cd backend
cp .env.example .env
# ou no Windows: copy .env.example .env
```

### 3. Testar conexão

```bash
cd backend
npm run db:test
```

Saída esperada: mensagem de sucesso com nome do banco e versão do PostgreSQL.

### 4. Parar / remover (opcional)

```bash
docker stop oppus-postgres
docker rm oppus-postgres
# volume persiste dados: docker volume rm oppus_pgdata
```

---

# 🔐 1. Usuários / ACL

> **Módulo backend:** `backend/src/modules/users` — identidade (login/JWT), perfis por tipo, cargos, roles e permissions.

### Padrão identidade + perfil

| `users.tipo` | Tabela de perfil (1:1) | Portal / app (futuro ou atual) |
|--------------|-------------------------|--------------------------------|
| `ADMIN` | `usuarios_admin` | Admin (`admin/`) |
| `MEMBRO` | `membros` | Operacional (`operacional/`) |
| `CLIENTE` | `clientes` (PF/PJ) **ou** `clientes_pj_representantes` (sócio com login) | Portal cliente (`cliente/`) — **futuro** |
| `FORNECEDOR` | `fornecedores` | Portal fornecedor (`fornecedor/`) — **futuro** |

**Regras:**

* **Login** (identificador + senha): `users.email`, `users.username` ou **CPF/CNPJ** do perfil vinculado (resolvido via join — não duplicar CPF/CNPJ em `users`).
* E-mail de contato nas tabelas de perfil pode ser o mesmo ou diferente do `users.email` (preferir sincronizar no auto-cadastro).
* Um registro em `users` com `tipo = CLIENTE` vincula-se a **apenas um** vínculo: conta em `clientes` (PF ou PJ) ou login de representante em `clientes_pj_representantes`.
* `user_id` nas tabelas de perfil é **nullable**: cadastro só negócio (criado pelo admin) pode existir sem login até convite ou auto-cadastro com credenciais.
* `users.ativo` e `*.ativo` do perfil devem ser alinhados na aprovação/ativação (ver `empresa_config.autocadastro_*_ativo`).

---

### **users**

* id (PK)
* email (UNIQUE)
* username (UNIQUE, nullable — identificador alternativo de login)
* senha_hash (nullable enquanto não houver convite / ativação de conta)
* tipo (ADMIN | MEMBRO | CLIENTE | FORNECEDOR)
* ativo (boolean)
* created_at
* updated_at

**Autenticação (identificador + senha):**

O cliente envia um único campo `login` (ou campos separados). O backend resolve o `users.id` nesta ordem:

1. **E-mail** — `users.email` (case-insensitive)
2. **Username** — `users.username` (case-insensitive; regras de formato na aplicação)
3. **CPF** (somente dígitos) — busca em:
   * `usuarios_admin.cpf` (`tipo = ADMIN`)
   * `membros.cpf` (`tipo = MEMBRO`)
   * `clientes_pf.cpf` → `clientes.user_id` (`tipo = CLIENTE`)
   * `clientes_pj_representantes.cpf` → `user_id` (`tipo = CLIENTE`)
4. **CNPJ** (somente dígitos) — busca em:
   * `clientes_pj.cnpj` → `clientes.user_id` (`tipo = CLIENTE`)
   * `fornecedores.cnpj` (`tipo = FORNECEDOR`)

> CPF/CNPJ permanecem nas tabelas de perfil (fonte da verdade). Não criar colunas `cpf`/`cnpj` em `users`.

---

### **usuarios_admin**

> Perfil do usuário interno. Exige `users.tipo = ADMIN`.

* id (PK)
* user_id (FK → users.id, UNIQUE, NOT NULL)
* nome
* cpf
* telefone
* cargo_id (FK → cargos.id)
* endereco_id (FK → enderecos.id, nullable)

---

### **membros**

> Perfil da equipe (promotora, supervisor, etc.). Exige `users.tipo = MEMBRO` quando `user_id` estiver preenchido.

* id (PK)
* user_id (FK → users.id, UNIQUE, nullable)
* nome
* cpf
* telefone
* tipo (freelancer | fixo)
* funcao_padrao_id (FK → funcoes.id)
* observacoes
* endereco_id (FK → enderecos.id, nullable)
* ativo (boolean)
* pix_chave
* pix_tipo (cpf | email | telefone | aleatoria)
* banco
* agencia
* conta

---

### **membro_tags**

* id (PK)
* nome (UNIQUE)

### **membros_tags** (N:N)

* membro_id (FK → membros.id)
* tag_id (FK → membro_tags.id)

---

### **membro_fotos**

> Fotos de **cadastro da promotora** (book operacional), distintas das fotos de ponto (`pontos.foto_url`). Arquivos no S3; metadados e vínculo nesta tabela.

* id (PK)
* membro_id (FK → membros.id)
* tipo (rosto | corpo_inteiro)
* foto_url (URL pública do objeto no S3)
* ordem (inteiro, opcional — ordem de exibição dentro do tipo)
* created_at

**Regras de negócio (cadastro promotora):**

* Mínimo **3** registros com `tipo = rosto`
* Mínimo **3** registros com `tipo = corpo_inteiro`
* Obrigatório no **auto-cadastro** do membro quando a função for **promotora** (antes de concluir o registro)
* Aplicável também ao cadastro assistido pelo usuário interno
* Prefixo sugerido no bucket: `membros/{membro_id}/rosto/` e `membros/{membro_id}/corpo-inteiro/`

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

# 📍 0. Endereços (compartilhado)

> Domínio reutilizável por perfis e cadastros. **`users` não armazena endereço** — o vínculo fica no perfil (`membros`, `clientes_*`, `fornecedores`, `usuarios_admin`) ou em `empresa_config`.

### **enderecos**

* id (PK)
* cep
* logradouro
* numero
* complemento (nullable)
* bairro
* cidade
* uf
* created_at
* updated_at

**Uso:** cada entidade referencia `endereco_id` (FK nullable). Integração com API de CEP preenche/atualiza esta tabela.

**Evolução (opcional):** se uma entidade precisar de vários endereços (cobrança, entrega, sede), criar `endereco_vinculos` (`owner_tipo`, `owner_id`, `endereco_id`, `tipo`) em vez de duplicar colunas.

| Entidade | Campo |
|----------|--------|
| `clientes` | `endereco_id` |
| `fornecedores` | `endereco_id` |
| `membros` | `endereco_id` |
| `usuarios_admin` | `endereco_id` |
| `empresa_config` | `endereco_id` |

---

# 🧾 2. Clientes e Orçamentos

> Padrão **cliente + especialização**: dados comuns em `clientes`; PF e PJ em tabelas 1:1. Orçamentos e eventos referenciam apenas `clientes.id`.

### **clientes**

* id (PK)
* tipo (PF | PJ)
* user_id (FK → users.id, UNIQUE, nullable)
* telefone
* email (contato; login em `users.email` quando houver conta)
* classificacao (corporativo | social | artistico | institucional, nullable)
* endereco_id (FK → enderecos.id, nullable)
* ativo (boolean)
* created_at
* updated_at

**Regras:**

* Todo cliente PF ou PJ possui **exatamente uma** linha em `clientes` e **uma** linha em `clientes_pf` **ou** `clientes_pj` (mesmo `id` / `cliente_id`).
* `tipo` deve coincidir com a tabela de especialização preenchida.

---

### **clientes_pf**

> Especialização PF (`clientes.tipo = PF`). `cliente_id` = `clientes.id`.

* cliente_id (PK, FK → clientes.id)
* nome
* cpf (UNIQUE)

---

### **clientes_pj**

> Especialização PJ (`clientes.tipo = PJ`). `cliente_id` = `clientes.id`.

* cliente_id (PK, FK → clientes.id)
* razao_social
* nome_fantasia
* cnpj (UNIQUE)

---

### **clientes_pj_representantes**

> Sócio/representante de um cliente PJ. Pode existir só como contato (`user_id` null) ou com login no portal (**futuro**).

* id (PK)
* cliente_id (FK → clientes.id) — deve referenciar cliente com `tipo = PJ`
* user_id (FK → users.id, UNIQUE, nullable)
* nome
* cpf
* telefone
* email
* cargo
* principal (boolean)
* ativo (boolean)

---

> **Portal cliente (futuro):** login da empresa → `clientes.user_id` (PJ); login do representante → `clientes_pj_representantes.user_id` (escopo via `cliente_id` do PJ).

---

### **orcamentos**

* id (PK)
* cliente_id (FK → clientes.id)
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
* status (planejamento | em_andamento | finalizado | cancelado)
* duracao_tipo (curto | medio | longo, nullable)
* centro_custo_id (FK → centros_custo.id, nullable)
* valor_previsto
* valor_realizado

---

### **centros_custo**

* id (PK)
* nome
* descricao (nullable)
* ativo (boolean)

---

### **evento_cronograma_etapas**

* id (PK)
* evento_id (FK → eventos.id)
* titulo
* descricao (nullable)
* data_prevista
* ordem
* responsavel_user_id (FK → users.id, nullable)
* status (pendente | em_andamento | concluida | atrasada)

---

### **evento_budget_itens**

* id (PK)
* evento_id (FK → eventos.id)
* centro_custo_id (FK → centros_custo.id, nullable)
* descricao
* valor_previsto
* valor_realizado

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
* tipo_pagamento (hora | diaria | cache)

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

# 💰 6. Financeiro

> **Pagamentos (quem recebe o dinheiro da empresa):** despesas referenciam o **beneficiário** — `membros` (equipe) ou `fornecedores` — além do `evento_id`.  
> **Recebimentos (quem paga o evento):** receitas referenciam o **cliente** (`clientes.id`) que contrata o evento, além do `evento_id` (derivado do orçamento aprovado).

### **plano_contas_categorias**

* id (PK)
* nome
* tipo (receita | despesa)
* codigo (nullable)
* pai_id (FK → plano_contas_categorias.id, nullable)
* ativo (boolean)

---

### **receitas**

> Representa o valor a receber do **cliente** pelo evento (pagamento do contratante). Ao aprovar orçamento (RF005), criar receita com `cliente_id` e `evento_id` preenchidos a partir do orçamento.

* id (PK)
* evento_id (FK → eventos.id)
* cliente_id (FK → clientes.id) — quem paga; espelha `orcamentos.cliente_id` na aprovação
* orcamento_id (FK → orcamentos.id, nullable) — rastreio da origem (aprovação)
* valor_total
* status (pendente | parcial | quitada | cancelada)
* created_at
* updated_at

**Regras:**

* `cliente_id` deve ser o mesmo cliente do orçamento/evento (`eventos` → `orcamentos.cliente_id`).
* Parcelas em `receita_parcelas` herdam o vínculo com o cliente via `receita_id` (consultas do portal cliente filtram por `receitas.cliente_id`).
* Não duplicar CPF/CNPJ do cliente em `receitas` — usar `clientes` + especialização PF/PJ.

---

### **receita_parcelas**

* id (PK)
* receita_id (FK → receitas.id)
* valor
* vencimento
* status (pendente | pago | vencido)
* categoria_id (FK → plano_contas_categorias.id, nullable)
* created_at
* updated_at

---

### **despesas**

> Representa **pagamentos** da empresa (contas a pagar): custo com equipe, fornecedor ou despesa recorrente. O beneficiário do pagamento é identificado por `membro_id` ou `fornecedor_id`.

* id (PK)
* evento_id (FK → eventos.id, nullable) — despesas recorrentes podem não ter evento
* tipo (fornecedor | equipe | recorrente)
* descricao
* valor
* status (pendente | parcial | paga | cancelada)
* categoria_id (FK → plano_contas_categorias.id, nullable)
* comprovante_url (nullable)
* membro_id (FK → membros.id, nullable) — **pagamento a membro** (`tipo = equipe`)
* fornecedor_id (FK → fornecedores.id, nullable) — **pagamento a fornecedor** (`tipo = fornecedor`)
* created_at
* updated_at

**Regras de vínculo (beneficiário):**

| `tipo` | `membro_id` | `fornecedor_id` | `evento_id` |
|--------|-------------|-----------------|-------------|
| `equipe` | **obrigatório** | null | obrigatório (custo do evento) |
| `fornecedor` | null | **obrigatório** | obrigatório |
| `recorrente` | null | null | nullable (despesa fixa da agência) |

* Não preencher `membro_id` e `fornecedor_id` na mesma linha.
* Lançamento pelo app operacional (RF061): em geral `tipo = equipe`, `membro_id` = usuário logado, `comprovante_url` quando houver anexo.
* `pagamentos_membros` consolida totais pagos ao membro no evento; linhas em `despesas` (`tipo = equipe`) alimentam esse controle.

---

### **notas_fiscais**

* id (PK)
* evento_id (FK → eventos.id, nullable)
* tipo (entrada | saida)
* numero
* serie (nullable)
* valor
* emitida_em
* status (pendente | emitida | cancelada)
* arquivo_url (nullable)
* observacoes (nullable)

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

> Perfil do fornecedor. Com portal: `user_id` + `users.tipo = FORNECEDOR`. Mantido neste domínio por vínculo com `evento_fornecedores` e financeiro.

* id (PK)
* user_id (FK → users.id, UNIQUE, nullable)
* nome
* cnpj
* telefone
* email (contato; login em `users.email` quando houver conta)
* endereco_id (FK → enderecos.id, nullable)
* ativo (boolean)
* nota_media (nullable, calculada ou cache)

---

### **fornecedor_contatos**

> Pontos de contato **sem** login (opcional). Quem acessa o portal usa `fornecedores.user_id`.

* id (PK)
* fornecedor_id (FK → fornecedores.id)
* nome
* cargo (nullable)
* telefone
* email (nullable)
* principal (boolean)

---

### **fornecedor_avaliacoes**

* id (PK)
* fornecedor_id (FK → fornecedores.id)
* evento_id (FK → eventos.id)
* nota (1–5)
* comentario (nullable)
* avaliado_por (FK → users.id)
* avaliado_em

---

### **evento_fornecedores**

* id (PK)
* evento_id (FK → eventos.id)
* fornecedor_id (FK → fornecedores.id)
* descricao
* custo
* rota_entrega (nullable)
* area (nullable)

---

# 📋 7. Auditoria e Checklist Pessoal

### **user_activity_log**

* id (PK)
* user_id (FK → users.id)
* acao
* entidade
* entidade_id (nullable)
* metadata (json, nullable)
* ip (nullable)
* created_at

---

### **user_checklist_diario**

* id (PK)
* user_id (FK → users.id)
* data
* descricao
* concluido (boolean)
* concluido_em (nullable)

---

# ✅ 8. Produtividade / Checklist (evento)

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

# ⚙️ 9. Configurações da Empresa

> Cadastro **único** da empresa operadora do sistema (não é multi-tenant).

### **empresa_config**

* id (PK)
* razao_social
* nome_fantasia
* cnpj
* telefone
* email
* endereco_id (FK → enderecos.id, nullable)
* logo_url (nullable)
* cor_primaria (nullable)
* cor_secundaria (nullable)
* autocadastro_cliente_ativo (boolean, default configurável — status inicial de `clientes.ativo` e `users.ativo` no auto-cadastro)
* autocadastro_fornecedor_ativo (boolean, default configurável — status inicial de `fornecedores.ativo`)
* autocadastro_membro_ativo (boolean, default configurável — status inicial de `users.ativo` e `membros.ativo` no auto-cadastro)
* portal_cliente_habilitado (boolean, default `false` — habilita criação de conta e área `cliente/` no frontend)
* portal_fornecedor_habilitado (boolean, default `false` — habilita criação de conta e área `fornecedor/` no frontend)
* updated_at

> O usuário interno define esses parâmetros na tela de configurações. Ao concluir um auto-cadastro **com credenciais**, criar `users` + perfil e aplicar `autocadastro_*_ativo` em **`users.ativo` e no `.ativo` do perfil**. Cadastro assistido sem login deixa `user_id` null até convite.

---

### **integracao_config**

> Integrações **configuráveis pelo usuário** da empresa. O armazenamento de arquivos (ex.: fotos de ponto, comprovantes, NF) usa infraestrutura própria do sistema (variáveis de ambiente no deploy) e **não** entra nesta tabela.

* id (PK)
* provedor (evolution | bradesco | openai | outro)
* chave
* valor (criptografado ou referência a env)
* ativo (boolean)
* updated_at

---

### **dashboard_widgets_usuario**

* id (PK)
* user_id (FK → users.id)
* widget_tipo (financeiro_resumo | eventos_mes | curva_caixa | kpis | pendencias)
* posicao
* visivel (boolean)
* config (json, nullable)

---

# 🔗 Observações Gerais de Modelagem

* Todas as chaves primárias são `id (PK)`
* Todas as relações são feitas via **foreign keys (FK)**
* Campos `UNIQUE` aplicados para:

  * cpf (`clientes_pf.cpf`)
  * cnpj (`clientes_pj.cnpj`)
  * `clientes.user_id` (conta do cliente)
  * `users.email`, `users.username` (login)
  * user_id em membros e usuarios_admin
* Campos opcionais são marcados como `nullable`
* Formulários utilizam estrutura **normalizada (sem JSON)** para performance e auditoria
* `users` é a entidade central para autenticação; no código, o domínio **Usuários / ACL** corresponde ao módulo `users` (não confundir com middleware de autenticação em `shared/middlewares`)
* `pontos` é a entidade central da operação (ligando diária, formulário e evidência)
* Todas as tabelas precisam de timestamps
* Status de **evento** inclui `cancelado`; preferir cancelamento lógico em vez de exclusão física
* **Histórico consolidado** de cliente, membro e fornecedor pode ser montado via joins (orçamentos, eventos, pontos, pagamentos) e complementado por `user_activity_log`
* **Pipeline / leads / multi-tenant** estão fora do escopo da modelagem atual
* `evento_fornecedores` + `fornecedor_avaliacoes` permitem rastrear participação e desempenho do fornecedor em projetos
* Despesas lançadas pelo app operacional devem preencher `comprovante_url` quando houver anexo
* **Receitas** vinculam-se ao **cliente** pagador (`receitas.cliente_id`); **despesas** vinculam-se ao **membro** ou **fornecedor** beneficiário (`membro_id` / `fornecedor_id`), conforme o `tipo`
* URLs de arquivos (`foto_url`, `comprovante_url`, `arquivo_url`, etc.) referenciam objetos já persistidos pela camada de armazenamento do backend; o cliente **não** configura credenciais de armazenamento na interface
* `membro_fotos` concentra o book de cadastro da promotora; não duplicar essas URLs em colunas da tabela `membros`
* Auto-cadastros leem `empresa_config.autocadastro_*_ativo` para definir o `ativo` inicial de cliente, fornecedor e membro (`users` + perfil quando houver conta)
* `users.tipo` determina o portal e o escopo de ACL; perfis de cliente não usam `cargos` (apenas `roles` / permissions específicas)
* `senha_hash` nullable permite cadastro de perfil primeiro e **convite para ativar conta** (definir fluxo na implementação)
* Endereços centralizados em `enderecos`; evitar repetir `cep`/`logradouro`/… em outras tabelas
* `clientes` é a entidade única referenciada por orçamentos; PF/PJ são especializações 1:1