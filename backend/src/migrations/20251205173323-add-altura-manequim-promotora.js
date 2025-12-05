'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Adicionar coluna Altura (em cm)
      await queryInterface.addColumn('promotora', 'altura', {
        type: Sequelize.INTEGER,
        allowNull: true, // Recomendado: true inicialmente para não quebrar registros já existentes
        comment: 'Altura da promotora em centímetros (ex: 165)'
      }, { transaction });

      // 2. Adicionar coluna Manequim (Enum)
      await queryInterface.addColumn('promotora', 'manequim', {
        type: Sequelize.ENUM('P', 'M', 'G'),
        allowNull: true, // Recomendado: true inicialmente
        comment: 'Tamanho de manequim: P, M ou G'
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
      // 1. Remover as colunas
      await queryInterface.removeColumn('promotora', 'manequim', { transaction });
      await queryInterface.removeColumn('promotora', 'altura', { transaction });

      // 2. Limpeza do tipo ENUM no Postgres
      // O Sequelize cria um tipo customizado no Postgres para o ENUM. 
      // É boa prática removê-lo ao desfazer a migração.
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_promotora_manequim";', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};