'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('sequencia', {
      nome: {
        type: Sequelize.DataTypes.STRING(50),
        primaryKey: true,
        allowNull: false,
      },
      proximo_valor: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('sequencia');
  }
};