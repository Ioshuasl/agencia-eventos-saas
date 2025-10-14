'use strict';

// Lista de todas as permissões da aplicação
const permissoes = [
  // Usuários
  { acao: 'usuario:criar', descricao: 'Permite criar novos usuários.' },
  { acao: 'usuario:listar', descricao: 'Permite listar todos os usuários.' },
  { acao: 'usuario:visualizar', descricao: 'Permite visualizar um usuário específico.' },
  { acao: 'usuario:editar', descricao: 'Permite editar um usuário.' },
  { acao: 'usuario:deletar', descricao: 'Permite deletar um usuário.' },
  { acao: 'usuario:gerenciar_permissoes', descricao: 'Permite adicionar/remover permissões de um usuário.' },

  // Clientes
  { acao: 'cliente:criar', descricao: 'Permite criar novos clientes.' },
  { acao: 'cliente:listar', descricao: 'Permite listar todos os clientes.' },
  { acao: 'cliente:visualizar', descricao: 'Permite visualizar um cliente específico.' },
  { acao: 'cliente:editar', descricao: 'Permite editar um cliente.' },
  { acao: 'cliente:deletar', descricao: 'Permite deletar um cliente.' },

  // Fornecedores
  { acao: 'fornecedor:criar', descricao: 'Permite criar novos fornecedores.' },
  { acao: 'fornecedor:listar', descricao: 'Permite listar todos os fornecedores.' },
  { acao: 'fornecedor:visualizar', descricao: 'Permite visualizar um fornecedor específico.' },
  { acao: 'fornecedor:editar', descricao: 'Permite editar um fornecedor.' },
  { acao: 'fornecedor:deletar', descricao: 'Permite deletar um fornecedor.' },

  // Promotoras
  { acao: 'promotora:criar', descricao: 'Permite criar novas promotoras.' },
  { acao: 'promotora:listar', descricao: 'Permite listar todas as promotoras.' },
  { acao: 'promotora:visualizar', descricao: 'Permite visualizar uma promotora específica.' },
  { acao: 'promotora:editar', descricao: 'Permite editar uma promotora.' },
  { acao: 'promotora:deletar', descricao: 'Permite deletar uma promotora.' },

  // Eventos
  { acao: 'evento:criar', descricao: 'Permite criar novos eventos.' },
  { acao: 'evento:listar', descricao: 'Permite listar todos os eventos.' },
  { acao: 'evento:visualizar', descricao: 'Permite visualizar um evento específico.' },
  { acao: 'evento:editar', descricao: 'Permite editar um evento.' },
  { acao: 'evento:deletar', descricao: 'Permite deletar um evento.' },
  { acao: 'evento:gerenciar_promotoras', descricao: 'Permite adicionar/remover promotoras de um evento.' },
  { acao: 'evento:gerenciar_fornecedores', descricao: 'Permite adicionar/remover fornecedores de um evento.' },

  // Financeiro
  { acao: 'financeiro:criar', descricao: 'Permite criar lançamentos financeiros.' },
  { acao: 'financeiro:listar', descricao: 'Permite listar todos os lançamentos financeiros.' },
  { acao: 'financeiro:editar', descricao: 'Permite editar um lançamento (ex: marcar como pago).' },
  { acao: 'financeiro:deletar', descricao: 'Permite deletar um lançamento financeiro.' },

  { acao: 'fechamento:executar', descricao: 'Permite executar o fechamento financeiro de um evento.' },

  
  // Relatório
  { acao: 'relatorio:visualizar', descricao: 'Permite visualizar relatórios básicos.' },
  { acao: 'relatorio:analise_clientes', descricao: 'Permite visualizar o relatório de análise e ranking de clientes.' },
  { acao: 'relatorio:rentabilidade', descricao: 'Permite visualizar o relatório de rentabilidade por tipo de evento.' },
  { acao: 'relatorio:fluxo_de_caixa', descricao: 'Permite visualizar o relatório de fluxo de caixa da empresa.' },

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