# Eventify CRM - Requisitos Funcionais

Abaixo está a listagem de todos os requisitos funcionais do sistema, mapeados a partir de seus módulos e regras de negócios estabelecidos no projeto.

### Módulo de Cliente

* cadastro de cliente (Pessoa Física e Pessoa Jurídica)
* listagem de clientes
* listar cliente por id e ver histórico de dados
* atualizar cliente
* excluir cliente
* vincular sócio ou sócios (representantes) caso cliente seja pessoa jurídica
* listar eventos vinculados ao cliente
* gestão do endereço do cliente
* classificação de cliente (Corporativo, Social, Artístico, Institucional) e rastreio de origem do lead

### Módulo de Eventos

* cadastro de evento
* listagem de eventos com status
* listar detalhes do evento por id
* atualizar evento
* excluir evento (ou alterar para cancelado)
* gestão do orçamento, custos previstos e centro de custos (Budgeting)
* listagem e acompanhamento do cronograma e etapas do evento
* gestão de checklist de tarefas atreladas ao evento
* montagem e gestão de equipe (Staff) para o evento, com modalidades de turno (Casting)
* gestão de fornecedores alocados em diversas áreas do evento
* acompanhamento e controle de faturas e notas fiscais do projeto

### Módulo de Pipeline (CRM Analítico)

* cadastro de leads / negociações
* visualização do funil de vendas em formato Kanban interativo
* atualização da fase em que o lead se encontra (Lead, Proposta, Negociação, Fechado, Perdido)
* atualizar informações do lead (probabilidade e valor esperado)
* excluir lead do pipeline

### Módulo de Fornecedores

* cadastro de fornecedor
* listagem de fornecedores e suas avaliações
* listar fornecedor por id / visualizar detalhes e contatos
* atualizar fornecedor
* excluir fornecedor
* vincular representantes / pontos de contato na empresa parceira
* rastrear em quantos projetos o fornecedor já participou

### Módulo de Equipe (Staff & RH)

* cadastro de equipe / staff (interno ou freelancer)
* listagem de membros da equipe
* visualizar membro e histórico por id
* atualizar cadastro do colaborador
* excluir ou inativar colaborador
* cadastrar e gerenciar dados bancários do colaborador (Chaves Pix)
* criar e mapear cargos da operação e definir tipos de comissionamento (Diária, Hora, Cachê)
* gerenciar perfis, tags e categorias de colaboradores

### Módulo de Acesso Mobile (Portal do Staff)

* acompanhamento e listagem dos jobs/turnos do dia atribuidos ao colaborador
* iniciar check-in na operação registrando foto no local
* realizar check-out finalizando turno da operação com foto
* anexar despesas e solicitar reembolsos rápidos anexando comprovante durante o evento

### Módulo Financeiro

* cadastro de contas a pagar e contas a receber (Transações)
* lançamento de transações pontuais e recorrentes (fixas ou parcelamentos)
* listagem de todas as movimentações financeiras
* atualização do status de faturamento / quitação da parcela (Pendente e Pago)
* detalhamento e controle das notas fiscais da agência
* gestão de categorias do plano de contas
* acompanhamento estatístico via gráficos de curva de caixa e margens operacionais

### Módulo de Usuários e Acessos

* cadastro de usuário do sistema atrelado à empresa
* listagem completa de usuários
* atualizar dados de usuário
* gerenciar cargos e perfis de segurança do sistema
* configurar matriz de permissões granulares por módulo para os funcionários
* painel de registro e log de histórico de atividades que o usuário executou
* lista inteligente e checagem de check-list diário de usuário

### Módulo de Dashboard e Gerencial

* montagem e customização de tela inteligente arrastando componentes
* controle numérico do resumo financeiro (dinheiro em conta, contas a pagar)
* acompanhamento em gráfico analítico das receitas nos últimos meses
* visualização condensada do volume de projetos do mês
* acompanhamento geral de andamento do fechamento comercial e dos tickets pendentes
* análise de desempenho de KPIs do negócio num todo (Performance BI)

### Módulo de Configurações Sensíveis

* edição dos dados da empresa locatária do sistema (tenant)
* gestão da identidade visual da empresa
* configuração de links, chaves e integrações com apps externos
* painel focado de segurança e regras sistêmicas automatizadas de comportamento