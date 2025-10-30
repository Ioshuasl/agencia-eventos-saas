'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('usuario', 'numero_telefone', {
      type: Sequelize.STRING(11),
      allowNull: true,
      after: 'senha' // Opcional: define onde a coluna aparece na tabela
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('usuario', 'numero_telefone');
  }
};