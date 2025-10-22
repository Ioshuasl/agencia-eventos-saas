'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('experiencia', [
      { descricao: 'Degustação' },
      { descricao: 'Panfletagem' },
      { descricao: 'Telemarketing' },
      { descricao: 'Captação de Leads' },
      { descricao: 'Monitoria' },
      { descricao: 'Recepção' },
      { descricao: 'Coordenação' },
      { descricao: 'Ação de Brindes' },
      { descricao: 'Abordagem' },
    ], {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('experiencia', null, {});
  }
};