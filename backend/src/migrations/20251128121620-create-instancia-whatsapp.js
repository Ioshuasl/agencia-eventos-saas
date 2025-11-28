'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('instancia_whatsapp', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      nome_api: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
        comment: 'Slug/ID usado na API da Evolution (ex: oppus_fin)'
      },
      numero_telefone: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: 'Número de telefone formatado para identificação'
      },
      funcoes_vinculadas: {
        // Importante: JSONB é específico e otimizado para Postgres
        type: Sequelize.JSONB, 
        allowNull: false,
        defaultValue: [],
        comment: 'Array de strings com os Enums das funções que esta instância atende'
      },
      ativa: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      // Timestamps em snake_case conforme sua config (underscored: true)
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('instancia_whatsapp');
  }
};