'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('grupo_whatsapp', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      nome: {
        type: Sequelize.STRING,
        allowNull: false
      },
      jid: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      instancia_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'instancia_whatsapp', // Nome da tabela referenciada
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL' // Se a instância for excluída, o grupo permanece mas fica sem vínculo
      },
      tipos_notificacao: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: []
      },
      ativo: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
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
    await queryInterface.dropTable('grupo_whatsapp');
  }
};