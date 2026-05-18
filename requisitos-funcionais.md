# Requisitos Funcionais — Oppus

Documento derivado de `documentacao.md`, `modelagem_db.md`, `readme.md` e referências de mercado (`exemplo-software-evento.md`).

> **Fora do escopo:** pipeline de vendas, gestão de leads e multi-tenant.  
> **Implementação futura:** portais `cliente/` e `fornecedor/` (RF073–RF082) — modelagem já prevê `users` + perfil.

---

### Identidade e perfis (`users`)

* tipos de usuário: `ADMIN`, `MEMBRO`, `CLIENTE`, `FORNECEDOR`
* cada perfil de domínio com `user_id` opcional (nullable) até criação de conta ou convite
* `usuarios_admin` ↔ `ADMIN`; `membros` ↔ `MEMBRO`; `clientes` (+ `clientes_pf` ou `clientes_pj`) / `clientes_pj_representantes` ↔ `CLIENTE`; `fornecedores` ↔ `FORNECEDOR`
* um `users` do tipo `CLIENTE` vincula-se a `clientes` (conta PF/PJ) ou a representante PJ (sem linha própria em `clientes`)
* login via **e-mail**, **username**, **CPF** ou **CNPJ** + senha (resolução do usuário conforme `users.tipo` e perfil)
* cadastro de `username` único por usuário (opcional no convite, obrigatório se política da empresa exigir)
* alinhar `users.ativo` com `ativo` do perfil na aprovação

---

### Cadastro público (autoatendimento)

* auto-cadastro de **cliente** PF: criar `clientes` + `clientes_pf` (+ `users` quando houver credenciais)
* auto-cadastro de **cliente** PJ: criar `clientes` + `clientes_pj` + representantes (+ `users` quando houver credenciais)
* auto-cadastro de **fornecedor**, com opção de criar `users` (`FORNECEDOR`) + vínculo em `fornecedores`
* auto-cadastro de **membro** da equipe (`users` `MEMBRO` + `membros` + credenciais)
* convite para cliente/fornecedor já cadastrado sem `user_id` ativar conta e preencher `user_id`
* validação de unicidade e campos obrigatórios (CPF, CNPJ, e-mail) em todos os auto-cadastros
* ao concluir auto-cadastro, aplicar `ativo` inicial conforme parâmetro do sistema (por perfil: cliente, fornecedor, membro)
* usuário interno pode listar, aprovar (ativar), complementar ou inativar cadastros feitos por auto-cadastro
* cadastro assistido pelo usuário interno permanece disponível para clientes, fornecedores e membros

---

### Módulo de clientes

* cadastro de cliente (registro em `clientes` + especialização PF ou PJ) — interno ou auto-cadastro
* cadastro de cliente pessoa física (PF) — `clientes` + `clientes_pf`
* cadastro de cliente pessoa jurídica (PJ) — `clientes` + `clientes_pj`
* auto-cadastro de cliente PF (formulário público / área de registro)
* auto-cadastro de cliente PJ (formulário público / área de registro)
* listagem de clientes (PF e PJ)
* listar cliente por id (PF ou PJ)
* atualizar cliente (PF ou PJ)
* excluir cliente (PF ou PJ)
* cadastro de representante ou sócio vinculado a cliente PJ
* listagem de representantes de um cliente PJ
* listar representante por id
* atualizar representante
* excluir representante
* definir representante principal do cliente PJ
* listar orçamentos vinculados ao cliente
* listar eventos vinculados ao cliente (via orçamento)
* gestão de endereço do cliente (PF e PJ) via tabela compartilhada `enderecos`
* cadastro e atualização de endereço (CEP, logradouro, número, complemento, bairro, cidade, UF) reutilizável em clientes, fornecedores, membros e empresa
* classificar cliente (Corporativo, Social, Artístico, Institucional)
* consultar histórico consolidado do cliente (orçamentos, eventos e alterações cadastrais)
* vincular conta de usuário (`users` tipo `CLIENTE`) ao registro em `clientes`
* representante PJ: cadastro de contato com ou sem `user_id` (login próprio — futuro portal)

---

### Módulo de orçamentos

* cadastro de orçamento (dados do evento, cliente PF ou PJ, descrição e valor total)
* listagem de orçamentos
* listar orçamento por id
* atualizar orçamento
* excluir orçamento
* cadastro de item de orçamento (descrição, quantidade, valor unitário)
* listagem de itens de um orçamento
* atualizar item de orçamento
* excluir item de orçamento
* editar e versionar orçamento (controle de versão)
* aprovar orçamento
* ao aprovar orçamento: gerar evento automaticamente
* ao aprovar orçamento: registrar receita no financeiro
* ao aprovar orçamento: permitir definição de parcelamento da receita

---

### Módulo de eventos

* cadastro de evento
* listagem de eventos
* listar evento por id
* atualizar evento
* excluir evento
* cancelar evento (status cancelado, preservando histórico)
* vincular evento a orçamento (e, por consequência, ao cliente)
* definir duração do evento (curto, médio ou longo prazo)
* alterar status do evento
* registrar histórico de alteração de status (log de status)
* vincular membros da equipe ao evento (função, valor de diária base e status)
* listar membros vinculados ao evento
* vincular fornecedores ao evento
* listar fornecedores vinculados ao evento
* finalizar evento somente quando todas as diárias estiverem concluídas
* finalizar evento somente quando todos os pontos estiverem registrados
* listar diárias do evento
* listar checklists do evento
* acesso consolidado a formulários, respostas e financeiro do evento (visão operacional)
* cadastro e acompanhamento de etapas do cronograma do evento
* gestão de budget do evento (custos previstos vs realizados)
* cadastro e uso de centros de custo no evento
* controle de notas fiscais e faturas vinculadas ao evento
* alocar fornecedores por área do evento

---

### Módulo de equipe

#### Sobre membros (cadastro geral)

* cadastro de membro da equipe (freelancer ou fixo) — interno ou auto-cadastro
* auto-cadastro de membro (criar conta: dados pessoais, função, credenciais)
* listagem de membros
* listar membro por id
* atualizar membro
* excluir membro
* inativar membro (sem perder histórico)
* definir função padrão do membro
* cadastro de endereço do membro (`endereco_id`, opcional)
* cadastrar e gerenciar dados bancários e chave Pix do membro
* atribuir tags e categorias ao colaborador
* consultar histórico consolidado do membro (eventos, diárias, pontos e pagamentos)
* login de membro da equipe (autenticação JWT)

#### Sobre fotos de cadastro (promotora)

* no **auto-cadastro** do membro promotora, enviar no mínimo **3 fotos de rosto** antes de concluir o registro
* no **auto-cadastro** do membro promotora, enviar no mínimo **3 fotos de corpo inteiro** antes de concluir o registro
* impedir conclusão do auto-cadastro de promotora sem atingir os mínimos de fotos
* upload das fotos para armazenamento S3 (pasta `membros/{id}/rosto` e `membros/{id}/corpo-inteiro`)
* registrar vínculo de cada foto na base (`membro_fotos`: tipo, URL, ordem)
* listar fotos de cadastro da promotora por id
* listar fotos agrupadas por tipo (rosto / corpo inteiro)
* adicionar foto de cadastro (respeitando tipo rosto ou corpo inteiro)
* substituir foto de cadastro existente
* remover foto de cadastro (excluir registro e objeto no S3)
* validar quantidade mínima antes de concluir ou ativar cadastro de promotora (auto-cadastro ou assistido)
* visualizar galeria de fotos de cadastro no perfil da promotora (usuário interno e próprio membro)

#### Sobre funções

* cadastro de função (ex.: promotora, supervisor)
* listagem de funções
* listar função por id
* atualizar função
* excluir função

#### Sobre alocação no evento

* vincular membro ao evento (com função, valor de diária base e status)
* listagem de membros por evento
* atualizar vínculo membro–evento
* remover membro do evento

#### Sobre diárias

* cadastro de diária (data, horário início/fim, intervalos opcionais, valor, tipo de pagamento: hora, diária ou cachê)
* listagem de diárias
* listar diária por id
* atualizar diária
* excluir diária
* listar todas as diárias de um membro
* listar diárias de um membro em determinado evento
* visualizar agenda de diárias do membro (app operacional)

#### Sobre controle de ponto

* registrar ponto de entrada (foto obrigatória e formulário obrigatório)
* registrar início de intervalo (opcional)
* registrar fim de intervalo (opcional)
* registrar ponto de saída (foto obrigatória e formulário obrigatório)
* validar sequência de pontos (entrada → intervalo → saída)
* listagem de pontos de uma diária
* listar ponto por id
* consultar histórico completo de pontos do membro
* armazenar evidência fotográfica do ponto (armazenamento interno do sistema)
* associar resposta de formulário ao registro de ponto

#### Sobre experiência do app operacional (freelancer)

* tela de **criar conta** (auto-cadastro de membro)
* fluxo de registro com etapa de fotos obrigatória para promotora (3 rosto + 3 corpo inteiro)
* visualizar agenda de diárias
* registrar ponto em campo (fluxo mobile: foto → formulário → confirmação)
* preencher formulários vinculados à diária ou ao ponto
* lançar despesas ou solicitar reembolso em campo
* anexar comprovante (foto ou arquivo) na despesa ou reembolso

---

### Módulo de formulários

#### Templates e estrutura

* cadastro de template de formulário
* listagem de templates
* listar template por id
* atualizar template
* excluir template (ou inativar template)
* reutilizar template em eventos
* duplicar formulário ou template
* criar instância independente a partir de um template
* disponibilizar formulários padrão (entrada, saída, relatórios)
* personalizar formulários padrão
* cadastro de campo dinâmico (texto, número, data, seleção, checkbox, imagem)
* definir obrigatoriedade e ordem dos campos
* associar formulário a evento, diária ou tipo de ponto

#### Versionamento

* versionar formulário (nova versão a partir do template)
* garantir imutabilidade da versão após uso em produção
* associar versão específica ao registro de ponto

#### Respostas

* preencher e enviar resposta de formulário
* impedir edição de resposta após envio
* registrar data, usuário e contexto da resposta (auditoria)
* visualizar todas as respostas de um evento
* filtrar respostas por membro, data e tipo de formulário
* exibir respostas em lista ou tabela
* visualizar histórico de respostas por membro
* agrupar respostas por diária
* visualizar resposta individual vinculada a um ponto (foto, horário e dados preenchidos)
* exibir respostas de forma amigável (não em JSON bruto)

---

### Módulo de fornecedores

* cadastro de fornecedor — interno ou auto-cadastro
* auto-cadastro de fornecedor (formulário público / área de registro)
* listagem de fornecedores
* listar fornecedor por id
* atualizar fornecedor
* excluir fornecedor
* associar fornecedor a evento (descrição do serviço e custo)
* listar eventos vinculados ao fornecedor
* definir rotas de entrega do fornecedor no evento
* registrar e atualizar custos do fornecedor no evento
* cadastro de representante ou ponto de contato do fornecedor
* listagem de contatos do fornecedor
* avaliar fornecedor após participação em evento
* consultar nota média e avaliações do fornecedor
* consultar quantidade de projetos e histórico de participação do fornecedor
* vincular conta de usuário (`users` tipo `FORNECEDOR`) ao perfil do fornecedor
* cadastro de endereço do fornecedor (`endereco_id`)

---

### Módulo financeiro

#### Receitas

* registrar receita automaticamente ao aprovar orçamento
* listagem de receitas
* listar receita por id
* atualizar receita
* cadastro de parcela de receita (valor e vencimento)
* listagem de parcelas de uma receita
* atualizar parcela
* acompanhar status das parcelas (ex.: pendente, pago, vencido)

#### Despesas

* cadastro de despesa vinculada a evento (tipo: fornecedor, equipe ou recorrente)
* listagem de despesas
* listar despesa por id
* atualizar despesa
* excluir despesa
* gerar pagamentos automáticos ao finalizar evento
* controlar pagamento progressivo por diária
* registrar pagamento a membro (valor total, valor pago e saldo devedor)
* listar saldo devedor por membro
* listar pagamentos de um membro em um evento

#### Despesas recorrentes

* cadastro de despesa recorrente (descrição, valor e periodicidade)
* listagem de despesas recorrentes
* listar despesa recorrente por id
* atualizar despesa recorrente
* excluir despesa recorrente

#### Plano de contas e notas fiscais

* cadastro de categoria do plano de contas (receita ou despesa)
* listagem hierárquica de categorias
* classificar receitas, despesas e parcelas por categoria
* cadastro de nota fiscal (entrada ou saída)
* vincular nota fiscal a evento
* anexar arquivo da nota fiscal
* acompanhar status da nota fiscal

#### Visão financeira

* visão consolidada de receitas, despesas e parcelas por evento
* listagem consolidada de movimentações (contas a pagar e a receber)
* indicadores visuais de status financeiro (cores e status)
* gráfico de curva de caixa
* gráfico de margens operacionais
* comparativo budget previsto vs realizado por evento

---

### Módulo de checklist (produtividade)

* cadastro de checklist vinculado a evento
* listagem de checklists
* listar checklist por id
* atualizar checklist
* excluir checklist
* cadastro de item de checklist
* listagem de itens do checklist
* atualizar item de checklist
* excluir item de checklist
* marcar item como concluído (registrar usuário e data da conclusão)
* desmarcar ou reabrir item de checklist

---

### Módulo de usuários e permissões (users)

#### Usuário admin

* cadastro de usuário admin (vinculado a `users` e perfil administrativo)
* listagem de usuários admin
* listar usuário admin por id
* atualizar usuário admin
* excluir usuário admin
* login de usuário admin (autenticação JWT)

#### Usuário base e ACL

* cadastro de usuário (email, username, senha, tipo ADMIN, MEMBRO, CLIENTE ou FORNECEDOR, status ativo)
* login com email + senha
* login com username + senha
* login com CPF + senha (admin, membro, cliente PF ou representante PJ)
* login com CNPJ + senha (cliente PJ ou fornecedor)
* listagem de usuários
* listar usuário por id
* atualizar usuário
* excluir ou desativar usuário
* cadastro de cargo
* listagem de cargos
* atualizar e excluir cargo
* vincular cargo a usuário admin
* cadastro de role (papel)
* cadastro de permission (permissão)
* vincular permissões a roles
* vincular roles a usuários
* controle de acesso (ACL) nas rotas e funcionalidades conforme permissões
* consultar log de atividades do usuário (auditoria na interface)
* checklist diário pessoal do usuário interno (criar, concluir e listar tarefas do dia)

---

### Módulo de relatórios

* exportar dados operacionais (CSV ou Excel)
* gerar relatórios filtrados (por evento, membro, período, tipo de formulário)
* exportar ou gerar relatório em PDF

---

### Módulo de notificações

* enviar alertas operacionais (ex.: pendências de ponto, diárias ou checklist)
* enviar alertas financeiros (ex.: parcelas a vencer ou saldo devedor)
* disparar notificações via WhatsApp (integração Evolution API)
* executar verificações e envios em tarefas agendadas (cron)

---

### Dashboard e visualização (usuário interno)

* visão geral de eventos ativos
* status das equipes por evento (completo, pendente, inconsistente)
* resumo financeiro (saldo, contas a pagar e a receber pendentes)
* volume de projetos/eventos do mês
* gráfico de receitas por período
* acompanhamento de KPIs operacionais e financeiros
* personalizar dashboard com widgets (posição e visibilidade por usuário)
* acesso rápido a formulários, respostas e financeiro a partir da tela do evento
* filtros e busca em listagens de respostas e dados operacionais
* paginação em listagens com grande volume de dados

---

### Módulo de configurações da empresa

* cadastro e edição dos dados da empresa (razão social, CNPJ, endereço, contatos)
* configuração de identidade visual (logo, cores primária e secundária)
* configurar se auto-cadastro de **cliente** entra com `ativo = true` ou `ativo = false`
* configurar se auto-cadastro de **fornecedor** entra com `ativo = true` ou `ativo = false`
* configurar se auto-cadastro de **membro** entra com `ativo = true` ou `ativo = false` (usuário e perfil membro)
* habilitar ou desabilitar **portal do cliente** (`portal_cliente_habilitado`)
* habilitar ou desabilitar **portal do fornecedor** (`portal_fornecedor_habilitado`)
* configuração de integrações externas configuráveis (WhatsApp/Evolution, bancos, OpenAI, etc.)
* ativar ou desativar integrações configuráveis
* armazenamento de arquivos (fotos, comprovantes, anexos) provido pelo sistema — sem cadastro de credenciais de armazenamento pelo cliente
* painel de segurança e regras automatizadas de comportamento do sistema

---

### Portal do cliente (implementação futura)

* login de cliente (`CLIENTE`) — PF, PJ ou representante com `user_id`
* visualizar orçamentos do próprio vínculo
* visualizar eventos e status relacionados
* visualizar parcelas/receitas e documentos do projeto (somente leitura)
* representante PJ: escopo restrito ao `cliente_id` (PJ) vinculado
* negar acesso a dados de outros clientes

---

### Portal do fornecedor (implementação futura)

* login de fornecedor (`FORNECEDOR`)
* visualizar eventos em que está alocado (`evento_fornecedores`)
* visualizar rotas, áreas e custos acordados (leitura)
* visualizar histórico de participação e avaliações
* negar acesso a dados de outros fornecedores

---

## Referência aos requisitos numerados

| Faixa | Domínio (`documentacao.md`) |
|-------|-----------------------------|
| RF070–RF072, RF072a–b | Auto-cadastro, parâmetro `ativo` inicial e gestão interna |
| RF001, RF001a–f | Clientes (`clientes` + PF/PJ), conta `users`, convite, histórico |
| RF002–RF005 | Orçamentos e aprovação |
| RF006–RF008, RF007a–c, RF008a | Eventos, cronograma, budget, cancelamento, NF |
| RF009–RF011, RF011a–g, RF011e–e1 | Equipe, auto-cadastro membro, fotos promotora, Pix, tags |
| RF012–RF017 | Ponto e autenticação de membro |
| RF018–RF039 | Formulários dinâmicos e respostas |
| RF040, RF040a–c, RF043, RF043a–c | Fornecedores, conta `users`, convite, contatos, avaliações |
| RF044–RF050, RF050a–d, RF061 | Financeiro, plano de contas, gráficos, comprovantes |
| RF051–RF054, RF054a–d | Usuários, ACL, login multi-identificador, log e checklist diário |
| RF055–RF057 | Checklist por evento |
| RF058–RF061 | App operacional (freelancer), auto-cadastro e despesas |
| RF062–RF065 | Dashboard e KPIs |
| RF066–RF069, RF069a–b | Configurações da empresa, auto-cadastro e portais |
| RF073–RF082 | Portais cliente e fornecedor (futuro) |
| RF036–RF037 | Relatórios e exportação |
