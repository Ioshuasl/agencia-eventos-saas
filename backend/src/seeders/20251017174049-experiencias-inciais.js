'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('experiencia', [
      { descricao: 'Vendas de Varejo' },
      { descricao: 'Atendimento ao Cliente' },
      { descricao: 'Merchandising e Reposição' },
      { descricao: 'Demonstração de Produtos' },
      { descricao: 'Coordenação de Eventos' },
      { descricao: 'Ações Promocionais em PDV' },
      { descricao: 'Telemarketing Ativo/Receptivo' },
      { descricao: 'Gestão de Mídias Sociais' },
      { descricao: 'Vendas de Cosméticos' },
      { descricao: 'Vendas de Eletrônicos' },
    ], {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('experiencia', null, {});
  }
};