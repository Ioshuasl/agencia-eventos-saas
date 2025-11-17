'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * Função 'up' é executada quando você roda a migração.
   * Ela adiciona as novas colunas.
   */
  async up(queryInterface, Sequelize) { // <-- Tipos removidos
    await Promise.all([
      queryInterface.addColumn('promotora', 'data_nascimento', {
        type: Sequelize.DATEONLY, // <-- Alterado de DataTypes.DATEONLY
        allowNull: false,
        defaultValue: '1970-01-01', 
      }),
      queryInterface.addColumn('promotora', 'foto_url', {
        type: Sequelize.STRING(255), // <-- Alterado de DataTypes.STRING
        allowNull: true,
      })
    ]);

    // Remove o default
    await queryInterface.changeColumn('promotora', 'data_nascimento', {
      type: Sequelize.DATEONLY,
      allowNull: false,
      defaultValue: null,
    });
  },

  /**
   * Função 'down' é executada quando você reverte a migração.
   * Ela remove as colunas.
   */
  async down(queryInterface, Sequelize) { // <-- Tipos removidos
    await Promise.all([
      queryInterface.removeColumn('promotora', 'data_nascimento'),
      queryInterface.removeColumn('promotora', 'foto_url')
    ]);
  }
};