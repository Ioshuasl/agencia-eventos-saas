# 📄 Documentação de Software

## Sistema de Gestão de Eventos

---

## 1. Escopo

O sistema tem como objetivo gerenciar o ciclo completo de eventos organizados por uma empresa de gestão de eventos, abrangendo desde o orçamento inicial até a execução operacional e fechamento financeiro.

O sistema contempla **quatro tipos de usuário** (`users.tipo`), cada um com perfil de domínio e área de acesso:

| Tipo | Perfil | Área (frontend) |
|------|--------|-----------------|
| `ADMIN` | `usuarios_admin` | Admin — gestão completa |
| `MEMBRO` | `membros` | Operacional — ponto, diárias, formulários |
| `CLIENTE` | `clientes` (PF/PJ) ou `clientes_pj_representantes` | Portal cliente — **implementação futura** |
| `FORNECEDOR` | `fornecedores` | Portal fornecedor — **implementação futura** |

* **Usuários internos (`ADMIN`)**
  Responsáveis pela gestão de eventos, orçamentos, equipes, fornecedores e financeiro.

* **Freelancers (`MEMBRO`)**
  Execução no evento, ponto, formulários e despesas. Podem **realizar o próprio cadastro** (incluindo fotos obrigatórias quando forem promotoras).

* **Clientes (`CLIENTE`)**
  Podem **realizar o próprio cadastro** (PF/PJ). Futuramente: portal para acompanhar orçamentos, eventos e financeiro do próprio vínculo.

* **Fornecedores (`FORNECEDOR`)**
  Podem **realizar o próprio cadastro**. Futuramente: portal para acompanhar eventos e entregas em que estiver alocado.

> Cadastros sem login inicial mantêm `user_id` null no perfil até convite ou auto-cadastro com credenciais.

---

### Funcionalidades dentro do escopo

* Gestão de clientes e orçamentos (endereço, classificação, histórico)
* Gestão de eventos (cronograma, budget, cancelamento, NF/faturas)
* Gestão de equipe e diárias (Pix, tags, inativação, tipo cachê, fotos de cadastro da promotora)
* Controle de ponto com validação (foto + formulário)
* Sistema de formulários dinâmicos com templates reutilizáveis
* Gestão de fornecedores (contatos, avaliações, histórico de projetos)
* Controle financeiro (receitas, despesas, recorrências, plano de contas, gráficos)
* Sistema de usuários com cargos e permissões (ACL) e log de atividades
* Checklist de tarefas (por evento e diário pessoal do usuário interno)
* Dashboard gerencial customizável com KPIs
* Configurações da empresa (dados, identidade visual, integrações configuráveis, regras de auto-cadastro — sem armazenamento de arquivos)
* Visualização e análise de dados operacionais
* Interface responsiva (mobile-first)
* **Auto-cadastro** de clientes, fornecedores e membros da equipe (com regras específicas por perfil)
* Modelagem **users + perfil** preparada para portais de cliente e fornecedor (implementação futura)

> **Fora do escopo (planejamento atual):** pipeline de vendas, gestão de leads e arquitetura multi-tenant.  
> **Implementação futura (documentada):** painéis `cliente/` e `fornecedor/` com acesso somente leitura ao escopo do próprio perfil.

---

## 2. Levantamento de Requisitos Funcionais

### 2.1 Clientes e Orçamentos

* RF001: Cadastrar clientes (Pessoa Física e Jurídica), com endereço (tabela `enderecos`) e classificação (Corporativo, Social, Artístico, Institucional) — pelo usuário interno ou **auto-cadastro**
* RF001e: Reutilizar cadastro de endereço (CEP, logradouro, número, bairro, cidade, UF) em clientes, fornecedores, membros e empresa
* RF001a: Consultar histórico consolidado do cliente (orçamentos, eventos e alterações cadastrais)
* RF001b: Cliente realizar **auto-cadastro** (PF ou PJ) via formulário público ou área dedicada
* RF001c: No auto-cadastro com credenciais, criar `users` (`tipo = CLIENTE`) vinculado a `clientes` + especialização (`clientes_pf` ou `clientes_pj`)
* RF001f: Manter `clientes` como entidade única referenciada por orçamentos (`cliente_id`), independentemente de PF ou PJ
* RF001d: Convidar cliente já cadastrado (sem `user_id`) a criar conta e vincular ao perfil existente
* RF002: Criar orçamento contendo dados do evento e custos
* RF003: Editar e versionar orçamentos
* RF004: Aprovar orçamento
* RF005: Ao aprovar:

  * Gerar evento automaticamente
  * Registrar valor a receber no financeiro
  * Permitir parcelamento

---

### 2.2 Gestão de Eventos

* RF006: Criar e gerenciar eventos
* RF007: Definir duração (curto, médio ou longo prazo)
* RF007a: Cancelar evento (status cancelado, preservando histórico; sem obrigatoriedade de exclusão física)
* RF007b: Gerenciar cronograma e etapas do evento (datas, ordem, responsável e status por etapa)
* RF007c: Acompanhar budget do evento (custos previstos vs realizados e centro de custos)
* RF008: Finalizar evento somente quando:

  * Todas as diárias forem concluídas
  * Todos os pontos forem registrados
* RF008a: Controlar notas fiscais e faturas vinculadas ao evento

---

### 2.3 Gestão de Equipe

* RF009: Cadastrar membros da equipe por evento
* RF010: Definir tipo de membro (promotora, supervisor, etc.)
* RF011: Criar diárias contendo:

  * Data
  * Horário
  * Intervalos (opcional)
  * Valor
  * Tipo de pagamento (diária, hora ou cachê)
* RF011a: Cadastrar e gerenciar dados bancários do membro (chave Pix e dados para pagamento)
* RF011b: Inativar membro sem perder histórico operacional e financeiro
* RF011c: Atribuir tags e categorias aos colaboradores (ex.: habilidades, disponibilidade)
* RF011d: Consultar histórico consolidado do membro (eventos, diárias, pontos e pagamentos)
* RF011e: Membro da equipe realizar **auto-cadastro** (criação de usuário tipo MEMBRO, perfil em `membros` e credenciais de acesso)
* RF011e1: No **auto-cadastro** (ou cadastro assistido) de membro com função **promotora**, exigir envio das fotos de cadastro **antes de concluir** o registro:

  * Mínimo **3** fotos de **rosto**
  * Mínimo **3** fotos de **corpo inteiro**
  * Upload para armazenamento S3 (infraestrutura do sistema)
  * Persistir vínculo em `membro_fotos` (tipo, URL, ordem)
* RF011f: Listar fotos de cadastro da promotora por tipo (rosto / corpo inteiro)
* RF011g: Adicionar, substituir ou remover fotos de cadastro (excluir objeto no S3 ao remover)

---

### 2.4 Controle de Ponto

* RF012: Login para membros da equipe
* RF013: Registro de entrada com:

  * Foto obrigatória
  * Formulário obrigatório
* RF014: Registro de intervalo (opcional)
* RF015: Registro de saída com:

  * Foto obrigatória
  * Formulário obrigatório
* RF016: Validar sequência de pontos
* RF017: Armazenar histórico completo

---

### 2.5 Formulários Dinâmicos

#### Templates e Reuso

* RF018: Criar templates de formulários
* RF019: Reutilizar templates em eventos
* RF020: Duplicar formulários
* RF021: Criar instância independente do template

#### Formulários Padrão

* RF022: Disponibilizar formulários padrão:

  * Entrada
  * Saída
  * Relatórios
* RF023: Permitir personalização

#### Estrutura

* RF024: Criar campos dinâmicos:

  * Texto, número, data, seleção, checkbox, imagem
* RF025: Definir obrigatoriedade
* RF026: Associar formulário a:

  * Evento
  * Diária
  * Tipo de ponto

#### Versionamento

* RF027: Versionar formulários
* RF028: Garantir imutabilidade após uso
* RF029: Associar versão ao ponto

---

### 2.6 Visualização de Respostas

#### Por Evento

* RF030: Visualizar todas as respostas de um evento
* RF031: Filtrar por membro, data e tipo de formulário
* RF032: Exibir em lista/tabela

#### Por Membro

* RF033: Visualizar histórico de respostas
* RF034: Agrupar por diária

#### Por Ponto

* RF035: Visualizar resposta individual com:

  * Foto
  * Horário
  * Dados preenchidos

#### Relatórios

* RF036: Exportar dados (CSV/Excel)
* RF037: Gerar relatórios filtrados

#### Auditoria

* RF038: Registrar data, usuário e contexto
* RF039: Impedir edição após envio

---

### 2.7 Fornecedores

* RF040: Cadastrar fornecedores — pelo usuário interno ou **auto-cadastro**
* RF040a: Fornecedor realizar **auto-cadastro** (dados da empresa e contato principal)
* RF040b: No auto-cadastro com credenciais, criar `users` (`tipo = FORNECEDOR`) vinculado a `fornecedores`
* RF040c: Convidar fornecedor já cadastrado (sem `user_id`) a criar conta
* RF041: Associar a eventos
* RF042: Definir rotas de entrega
* RF043: Registrar custos
* RF043a: Cadastrar representantes e pontos de contato do fornecedor
* RF043b: Avaliar fornecedor após participação em eventos
* RF043c: Consultar histórico e quantidade de projetos em que o fornecedor participou

---

### 2.8 Financeiro

#### Receitas

* RF044: Registrar valor ao aprovar orçamento
* RF045: Permitir parcelamento
* RF046: Acompanhar status de parcelas

#### Despesas

* RF047: Gerar pagamentos automáticos ao finalizar evento
* RF048: Controlar pagamento por diária (progressivo)
* RF049: Controlar saldo devedor por membro

#### Recorrência

* RF050: Cadastrar despesas recorrentes
* RF050a: Classificar movimentações por plano de contas (categorias financeiras)
* RF050b: Registrar e controlar notas fiscais da agência e por evento
* RF050c: Visualizar gráficos de curva de caixa e margens operacionais
* RF050d: Listar movimentações financeiras consolidadas (contas a pagar e a receber)

---

### 2.9 Usuários e Permissões

> **Módulo backend:** `users` (`backend/src/modules/users`) — cadastro de usuários, autenticação, cargos, roles e ACL.

* RF051: Cadastrar usuários (`ADMIN`, `MEMBRO`, `CLIENTE`, `FORNECEDOR`) e vincular ao perfil de domínio correspondente
* RF052: Definir cargos
* RF053: Implementar ACL
* RF054: Autenticação segura (JWT) com login por **e-mail**, **username** ou **CPF/CNPJ** + senha
* RF054c: Cadastrar e validar `username` único em `users` (formato definido na aplicação)
* RF054d: Resolver login por CPF/CNPJ consultando o perfil vinculado ao `users.tipo` (sem armazenar documento em `users`)
* RF054a: Registrar log de atividades do usuário (ações relevantes no sistema)
* RF054b: Checklist diário pessoal do usuário interno (tarefas do dia, distinto do checklist do evento)

---

### 2.10 Produtividade

* RF055: Criar checklist de tarefas
* RF056: Marcar tarefas como concluídas
* RF057: Associar tarefas a eventos

---

### 2.11 Cadastro público (autoatendimento)

* RF070: Disponibilizar fluxos de **auto-cadastro** distintos para cliente, fornecedor e membro da equipe
* RF071: Validar dados mínimos e unicidade (CPF, CNPJ, e-mail) nos auto-cadastros
* RF072: Ao concluir auto-cadastro, definir `ativo` conforme `empresa_config` no **perfil** e em **`users`** (quando houver conta):

  * `autocadastro_cliente_ativo` → `clientes.ativo` e `users.ativo`
  * `autocadastro_fornecedor_ativo` → `fornecedores.ativo` e `users.ativo`
  * `autocadastro_membro_ativo` → `membros.ativo` e `users.ativo`
* RF072a: Usuário interno configurar, por perfil, se auto-cadastro entra **ativo** (`true`) ou **inativo** (`false`, aguardando aprovação)
* RF072b: Permitir que o usuário interno visualize, aprove (ativar), rejeite (manter inativo) ou complemente cadastros realizados via auto-cadastro

---

### 2.12 Freelancers (App Operacional)

* RF058: Visualizar agenda de diárias
* RF059: Registrar ponto
* RF060: Preencher formulários
* RF061: Lançar despesas/reembolsos com anexo de comprovante (foto ou arquivo)

---

### 2.13 Dashboard e Análise Gerencial

* RF062: Exibir resumo financeiro (saldo, pendências de pagamento e recebimento)
* RF063: Exibir volume de projetos/eventos por período
* RF064: Personalizar dashboard com widgets (layout configurável por usuário)
* RF065: Acompanhar KPIs operacionais e financeiros do negócio

---

### 2.14 Configurações da Empresa

* RF066: Cadastrar e editar dados da empresa (razão social, CNPJ, contatos)
* RF067: Configurar identidade visual (logo, cores principais)
* RF068: Configurar integrações externas configuráveis pelo cliente (WhatsApp/Evolution, bancos, OpenAI, etc.). O armazenamento de arquivos é infraestrutura do sistema (deploy/env), sem cadastro pelo usuário
* RF069: Painel de segurança e regras automatizadas de comportamento do sistema
* RF069a: Configurar regras de auto-cadastro (status inicial ativo/inativo por cliente, fornecedor e membro)
* RF069b: Habilitar ou desabilitar portais futuros (`portal_cliente_habilitado`, `portal_fornecedor_habilitado`)

---

### 2.15 Portais Cliente e Fornecedor (implementação futura)

> Requer `users` + perfil vinculado (`user_id`). ACL restrita ao próprio escopo (somente leitura na primeira versão do portal).

#### Portal do cliente (`CLIENTE`)

* RF073: Login de cliente (PF, PJ ou representante com `user_id`)
* RF074: Visualizar orçamentos vinculados ao próprio cliente
* RF075: Visualizar eventos e status derivados dos orçamentos aprovados
* RF076: Visualizar parcelas/receitas e documentos do próprio projeto (somente leitura)
* RF077: Representante PJ: acesso limitado aos dados do `cliente_id` (PJ) ao qual está vinculado

#### Portal do fornecedor (`FORNECEDOR`)

* RF078: Login de fornecedor
* RF079: Visualizar eventos em que o fornecedor está em `evento_fornecedores` (escopo, custos, rotas)
* RF080: Visualizar histórico de participação e avaliações recebidas (somente leitura)

#### Regras transversais dos portais

* RF081: Negar acesso a dados de outros clientes/fornecedores (isolamento por perfil)
* RF082: Respeitar `users.ativo` e `*.ativo` do perfil; usuário inativo não autentica

---

## 3. Levantamento de Requisitos Não Funcionais

### Usabilidade

* RNF001: Interface simples e intuitiva
* RNF002: Mobile-first
* RNF003: Fluxos rápidos para uso em campo
* RNF004: Baixa curva de aprendizado

---

### Performance

* RNF005: Suporte a eventos longos (até 6 meses)
* RNF006: Alta performance em consultas de dados
* RNF007: Paginação em listagens grandes

---

### Escalabilidade

* RNF008: Suporte a múltiplos eventos simultâneos
* RNF009: Crescimento de usuários e freelancers

---

### Segurança

* RNF011: Autenticação via JWT (identificador flexível: e-mail, username, CPF ou CNPJ)
* RNF012: Controle de acesso (ACL)
* RNF013: Proteção de dados (LGPD)
* RNF014: Armazenamento seguro de imagens

---

### Confiabilidade

* RNF015: Integridade dos registros de ponto
* RNF016: Consistência financeira
* RNF017: Logs de auditoria

---

### Disponibilidade

* RNF018: Sistema 24/7
* RNF019: Alta disponibilidade para registro de ponto

---

### Manutenibilidade

* RNF020: Arquitetura modular
* RNF021: Separação de domínios
* RNF022: Facilidade de evolução

---

## 4. UI e UX

### Diretrizes Gerais

* Interface moderna, limpa e objetiva
* Priorização de ações críticas (ex: bater ponto)
* Redução de cliques e complexidade
* Feedback visual claro (status, erros, sucesso)

---

### Experiência do Usuário Interno

#### Dashboard

* Visão geral de eventos ativos
* Status das equipes:

  * Completo
  * Pendente
  * Inconsistente
* Widgets configuráveis (financeiro, projetos do mês, pendências operacionais)
* Gráficos de receita, curva de caixa e margem
* KPIs resumidos (eventos ativos, parcelas a vencer, equipes inconsistentes)

---

#### Auto-cadastro (cliente, fornecedor, membro)

* Formulários públicos ou telas de registro separadas por perfil
* Validação em tempo real de campos obrigatórios e documentos (CPF/CNPJ)
* Feedback claro ao finalizar (conta ativa imediatamente ou aguardando aprovação, conforme configuração do sistema)

#### Auto-cadastro de membro / promotora (app operacional)

* Fluxo mobile-first: dados pessoais → função (promotora) → upload das fotos → credenciais
* Indicador visual de quantidade mínima (**3 rosto + 3 corpo inteiro**) antes de concluir
* Bloqueio de conclusão do cadastro sem atingir os mínimos de fotos (quando promotora)
* Galeria por tipo (rosto / corpo inteiro) após o registro

#### Gestão de cadastros externos (usuário interno)

* Configurar se auto-cadastro de cliente, fornecedor e membro entra ativo ou inativo (parâmetros do sistema)
* Listar cadastros realizados via auto-cadastro (filtro por `ativo` pendente)
* Aprovar (ativar), complementar ou inativar cadastro de cliente, fornecedor ou membro
* Upload assistido de fotos de promotora quando o cadastro tiver sido iniciado sem imagens suficientes

---

#### Tela de Evento

* Lista de membros da equipe
* Status de diárias
* Cronograma e etapas do evento
* Budget: previsto vs realizado por centro de custo
* Notas fiscais e faturas do projeto
* Acesso rápido a:

  * Formulários
  * Respostas
  * Financeiro

---

#### Visualização de Formulários

* Exibição amigável (não JSON)
* Campos organizados por contexto
* Filtros rápidos
* Busca eficiente

---

#### Financeiro

* Visão clara de:

  * Receitas
  * Despesas
  * Parcelas
  * Movimentações por categoria (plano de contas)
* Indicadores visuais (cores/status)
* Gráficos de fluxo de caixa e margem operacional

---

#### Configurações

* Dados cadastrais da empresa
* Identidade visual (logo e tema)
* Integrações configuráveis (WhatsApp, bancos, OpenAI, etc.)
* Regras de auto-cadastro (ativo imediato ou aprovação pendente, por perfil)
* Log de atividades dos usuários

---

### Experiência dos Clientes (portal — futuro)

* Dashboard com orçamentos e eventos do próprio vínculo
* Detalhe do evento: cronograma, status, parcelas (leitura)
* Conta PJ: opção futura de múltiplos representantes com login (`clientes_pj_representantes.user_id`)

### Experiência dos Fornecedores (portal — futuro)

* Lista de eventos alocados
* Detalhe: área, rota de entrega, custo acordado (leitura)

### Experiência dos Freelancers

#### Primeiro acesso / registro

* Tela de **criar conta** (auto-cadastro de membro)
* Etapa obrigatória de fotos para quem se registra como promotora

#### Tela Principal

* Agenda de diárias
* Botão de ação principal:

  * "Bater ponto"

---

#### Registro de Ponto

Fluxo simples:

1. Tirar foto
2. Preencher formulário
3. Confirmar

#### Despesas em Campo

* Lançamento rápido com anexo de comprovante
* Acompanhamento do status do reembolso

---

#### Interface Mobile

* Botões grandes
* Navegação simples
* Carregamento rápido
* Feedback imediato

---

### Boas Práticas de UX

* Evitar sobrecarga de informação
* Priorizar leitura rápida (scan)
* Uso de cores para status:

  * Verde → ok
  * Amarelo → atenção
  * Vermelho → problema
* Feedback em tempo real