# 📄 Documentação de Software

## Sistema de Gestão de Eventos

---

## 1. Escopo

O sistema tem como objetivo gerenciar o ciclo completo de eventos organizados por uma empresa de gestão de eventos, abrangendo desde o orçamento inicial até a execução operacional e fechamento financeiro.

O sistema contempla dois perfis principais:

* **Usuários internos (empresa)**
  Responsáveis pela gestão de eventos, orçamentos, equipes, fornecedores e financeiro.

* **Freelancers (membros da equipe)**
  Responsáveis pela execução das atividades no evento, registro de ponto, preenchimento de formulários e lançamento de despesas.

---

### Funcionalidades dentro do escopo

* Gestão de clientes e orçamentos
* Gestão de eventos
* Gestão de equipe e diárias
* Controle de ponto com validação (foto + formulário)
* Sistema de formulários dinâmicos com templates reutilizáveis
* Gestão de fornecedores
* Controle financeiro (receitas, despesas, recorrências)
* Sistema de usuários com cargos e permissões (ACL)
* Checklist de tarefas
* Visualização e análise de dados operacionais
* Interface responsiva (mobile-first)

---

## 2. Levantamento de Requisitos Funcionais

### 2.1 Clientes e Orçamentos

* RF001: Cadastrar clientes (Pessoa Física e Jurídica)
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
* RF008: Finalizar evento somente quando:

  * Todas as diárias forem concluídas
  * Todos os pontos forem registrados

---

### 2.3 Gestão de Equipe

* RF009: Cadastrar membros da equipe por evento
* RF010: Definir tipo de membro (promotora, supervisor, etc.)
* RF011: Criar diárias contendo:

  * Data
  * Horário
  * Intervalos (opcional)
  * Valor
  * Tipo de pagamento (diária ou hora)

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

* RF040: Cadastrar fornecedores
* RF041: Associar a eventos
* RF042: Definir rotas de entrega
* RF043: Registrar custos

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

---

### 2.9 Usuários e Permissões

> **Módulo backend:** `users` (`backend/src/modules/users`) — cadastro de usuários, autenticação, cargos, roles e ACL.

* RF051: Cadastrar usuários
* RF052: Definir cargos
* RF053: Implementar ACL
* RF054: Autenticação segura

---

### 2.10 Produtividade

* RF055: Criar checklist de tarefas
* RF056: Marcar tarefas como concluídas
* RF057: Associar tarefas a eventos

---

### 2.11 Freelancers (App Operacional)

* RF058: Visualizar agenda de diárias
* RF059: Registrar ponto
* RF060: Preencher formulários
* RF061: Lançar despesas/reembolsos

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
* RNF010: Preparado para multi-tenant (futuro)

---

### Segurança

* RNF011: Autenticação via JWT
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

---

#### Tela de Evento

* Lista de membros da equipe
* Status de diárias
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
* Indicadores visuais (cores/status)

---

### Experiência dos Freelancers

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