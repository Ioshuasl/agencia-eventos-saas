'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Insere a configuração inicial para a sequência de eventos
    await queryInterface.bulkInsert('sequencia', [{
      nome: 'evento',
      proximo_valor: 1 
      // Ajuste o proximo_valor se seus IDs não começarem do 1
      // ou se você quiser que comece de outro número.
    }], {});
  },

  async down (queryInterface, Sequelize) {
    // Remove a configuração ao reverter
    await queryInterface.bulkDelete('sequencia', { nome: 'evento' }, {});
  }
};