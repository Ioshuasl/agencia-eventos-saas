'use strict';

// Lista de todas as permissões da aplicação
const permissoes = [
  // Usuários (Admin)
  { acao: 'usuario:criar', descricao: 'Permite criar novos usuários.' },
  { acao: 'usuario:listar', descricao: 'Permite listar todos os usuários.' },
  { acao: 'usuario:visualizar', descricao: 'Permite visualizar um usuário específico.' },
  { acao: 'usuario:editar', descricao: 'Permite editar um usuário.' },
  { acao: 'usuario:deletar', descricao: 'Permite deletar um usuário.' },
  { acao: 'usuario:gerenciar_permissoes', descricao: 'Permite adicionar/remover permissões de um usuário.' },

  // Clientes (Admin)
  { acao: 'cliente:criar', descricao: 'Permite criar novos clientes.' },
  { acao: 'cliente:listar', descricao: 'Permite listar todos os clientes.' },
  { acao: 'cliente:visualizar', descricao: 'Permite visualizar um cliente específico.' },
  { acao: 'cliente:editar', descricao: 'Permite editar um cliente.' },
  { acao: 'cliente:deletar', descricao: 'Permite deletar um cliente.' },

  // Fornecedores (Admin)
  { acao: 'fornecedor:criar', descricao: 'Permite criar novos fornecedores.' },
  { acao: 'fornecedor:listar', descricao: 'Permite listar todos os fornecedores.' },
  { acao: 'fornecedor:visualizar', descricao: 'Permite visualizar um fornecedor específico.' },
  { acao: 'fornecedor:editar', descricao: 'Permite editar um fornecedor.' },
  { acao: 'fornecedor:deletar', descricao: 'Permite deletar um fornecedor.' },

  // Produtos (Admin - Gerenciamento de Produtos)
  { acao: 'produto:criar', descricao: 'Permite criar novos produtos de fornecedores.' },
  { acao: 'produto:listar', descricao: 'Permite listar todos os produtos.' },
  { acao: 'produto:visualizar', descricao: 'Permite visualizar um produto específico.' },
  { acao: 'produto:editar', descricao: 'Permite editar um produto.' },
  { acao: 'produto:deletar', descricao: 'Permite deletar um produto.' },

  // Categorias de Fornecedor (Admin - Gerenciamento de Categorias)
  { acao: 'categoria:criar', descricao: 'Permite criar novas categorias de fornecedor.' },
  { acao: 'categoria:listar', descricao: 'Permite listar todas as categorias.' },
  { acao: 'categoria:visualizar', descricao: 'Permite visualizar uma categoria específica.' },
  { acao: 'categoria:editar', descricao: 'Permite editar uma categoria.' },
  { acao: 'categoria:deletar', descricao: 'Permite deletar uma categoria.' },

  // Promotoras (Admin - Gerenciamento de Perfil)
  { acao: 'promotora:criar', descricao: 'Permite criar novas promotoras.' },
  { acao: 'promotora:listar', descricao: 'Permite listar todas as promotoras.' },
  { acao: 'promotora:visualizar', descricao: 'Permite visualizar uma promotora específica.' },
  { acao: 'promotora:editar', descricao: 'Permite editar uma promotora.' },
  { acao: 'promotora:deletar', descricao: 'Permite deletar uma promotora.' },

  // Eventos (Admin)
  { acao: 'evento:criar', descricao: 'Permite criar novos eventos.' },
  { acao: 'evento:listar', descricao: 'Permite listar todos os eventos.' },
  { acao: 'evento:visualizar', descricao: 'Permite visualizar um evento específico.' },
  { acao: 'evento:editar', descricao: 'Permite editar um evento.' },
  { acao: 'evento:deletar', descricao: 'Permite deletar um evento.' },

  // Formulários (Admin - Gerenciamento de Templates)
  { acao: 'formulario:criar', descricao: 'Permite criar novos templates de formulário.' },
  { acao: 'formulario:listar', descricao: 'Permite listar os templates de formulário.' },
  { acao: 'formulario:visualizar', descricao: 'Permite visualizar um template de formulário e suas respostas.' },
  { acao: 'formulario:editar', descricao: 'Permite editar um template de formulário.' },
  { acao: 'formulario:deletar', descricao: 'Permite deletar um template de formulário.' },

  // Financeiro (Admin)
  { acao: 'financeiro:criar', descricao: 'Permite criar lançamentos financeiros.' },
  { acao: 'financeiro:listar', descricao: 'Permite listar todos os lançamentos financeiros.' },
  { acao: 'financeiro:editar', descricao: 'Permite editar um lançamento (ex: marcar como pago).' },
  { acao: 'financeiro:deletar', descricao: 'Permite deletar um lançamento financeiro.' },

  { acao: 'fechamento:executar', descricao: 'Permite executar o fechamento financeiro de um evento.' },

  
  // Relatórios (Admin)
  { acao: 'relatorio:visualizar', descricao: 'Permite visualizar relatórios básicos.' },
  { acao: 'relatorio:analise_clientes', descricao: 'Permite visualizar o relatório de análise e ranking de clientes.' },
  { acao: 'relatorio:rentabilidade', descricao: 'Permite visualizar o relatório de rentabilidade por tipo de evento.' },
  { acao: 'relatorio:fluxo_de_caixa', descricao: 'Permite visualizar o relatório de fluxo de caixa da empresa.' },

  // ---- (Fluxo de Trabalho da Promotora) ----
  { acao: 'promotora:bater_ponto', descricao: '(Promotora) Permite registrar entrada e saída no app.' },
  { acao: 'promotora:visualizar_ponto', descricao: '(Promotora) Permite ver seu histórico de pontos.' },
  { acao: 'promotora:gerenciar_diaria', descricao: '(Promotora) Permite adicionar/remover gastos e descontos da sua diária.' },
  { acao: 'promotora:visualizar_diaria', descricao: '(Promotora) Permite visualizar os detalhes e ajustes da sua diária.' },
  
  // (Usadas na rota RespostaFormularioRoutes)
  { acao: 'formulario:responder', descricao: '(Promotora) Permite enviar respostas para um formulário de uma diária.' },
  { acao: 'formulario:visualizar_respostas', descricao: '(Promotora/Admin) Permite visualizar respostas de formulário.' },

];


module.exports = {
  up: async (queryInterface, Sequelize) => {
    
    // Insere todas as permissões na tabela 'permissoes'
    await queryInterface.bulkInsert('permissoes', permissoes, {});
  },

  down: async (queryInterface, Sequelize) => {
    // Remove todas as permissões da tabela
    await queryInterface.bulkDelete('permissoes', null, {});
  }
};