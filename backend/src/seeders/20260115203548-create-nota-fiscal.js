'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('nota_fiscal', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      modelo: {
        type: Sequelize.ENUM('NFE', 'NFSE'),
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('solicitacao', 'emitida', 'cancelada'),
        allowNull: false,
        defaultValue: 'solicitacao'
      },
      numero: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      serie: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      valor: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true
      },
      data_emissao: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      url_arquivo: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      observacao: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      evento_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'evento', // Certifique-se que o nome da tabela no banco é 'evento' (singular ou plural conforme sua config)
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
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
    await queryInterface.dropTable('nota_fiscal');
    
    // Em Postgres, os ENUMs são criados como tipos personalizados no banco.
    // É uma boa prática removê-los ao desfazer a migração para não dar erro se rodar o up novamente.
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_nota_fiscal_modelo";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_nota_fiscal_status";');
  }
};