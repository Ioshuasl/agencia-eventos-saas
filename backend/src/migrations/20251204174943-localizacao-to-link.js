'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Remover as colunas antigas (se existirem)
      await queryInterface.removeColumn('evento', 'latitude', { transaction });
      await queryInterface.removeColumn('evento', 'longitude', { transaction });
      await queryInterface.removeColumn('evento', 'endereco', { transaction });
      await queryInterface.removeColumn('evento', 'cidade', { transaction });
      await queryInterface.removeColumn('evento', 'estado', { transaction });

      // 2. Adicionar a nova coluna de link
      await queryInterface.addColumn('evento', 'link_localizacao', {
        type: Sequelize.STRING(500), // Tamanho maior para garantir URLs longas do Maps
        allowNull: true,
        comment: 'Link direto da localização (Google Maps/Waze)'
      }, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    // Caso precise reverter, remove o link e recria as colunas antigas
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.removeColumn('evento', 'link_localizacao', { transaction });
      
      // Recria as colunas antigas (simplificado)
      await queryInterface.addColumn('evento', 'latitude', { type: Sequelize.STRING(50) }, { transaction });
      await queryInterface.addColumn('evento', 'longitude', { type: Sequelize.STRING(50) }, { transaction });
      await queryInterface.addColumn('evento', 'endereco', { type: Sequelize.STRING(255) }, { transaction });
      await queryInterface.addColumn('evento', 'cidade', { type: Sequelize.STRING(100) }, { transaction });
      await queryInterface.addColumn('evento', 'estado', { type: Sequelize.STRING(10) }, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};