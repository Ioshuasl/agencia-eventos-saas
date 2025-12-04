'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('evento', 'manter_valor_manual', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Define se o valor total do evento é manual (true) ou calculado pelos itens (false)'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('evento', 'manter_valor_manual');
  }
};