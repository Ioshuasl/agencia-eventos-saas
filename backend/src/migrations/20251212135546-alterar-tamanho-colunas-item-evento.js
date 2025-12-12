'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Iniciamos uma transação para garantir que ambas as alterações ocorram ou nenhuma ocorra
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Alterar 'descricao' para 500 caracteres
      await queryInterface.changeColumn('item_evento', 'descricao', {
        type: Sequelize.STRING(500),
        allowNull: false,
      }, { transaction });

      // 2. Alterar 'tipo_unidade' para 500 caracteres
      await queryInterface.changeColumn('item_evento', 'tipo_unidade', {
        type: Sequelize.STRING(500),
        allowNull: false,
      }, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // Reverter 'descricao' para o tamanho original (300, conforme seu model anterior)
      await queryInterface.changeColumn('item_evento', 'descricao', {
        type: Sequelize.STRING(300),
        allowNull: false,
      }, { transaction });

      // Reverter 'tipo_unidade' para o tamanho original (50, conforme seu model anterior)
      await queryInterface.changeColumn('item_evento', 'tipo_unidade', {
        type: Sequelize.STRING(50),
        allowNull: false,
      }, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};