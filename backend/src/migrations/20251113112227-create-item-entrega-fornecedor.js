// migrations/YYYYMMDDHHMMSS-create-item-entrega-fornecedor.js

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('item_entrega_fornecedor', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      evento_fornecedor_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'evento_fornecedor', // O nome da tabela pai
          key: 'id',
        },
        onDelete: 'CASCADE', // Se o vínculo EventoFornecedor for deletado, os itens também são
        onUpdate: 'CASCADE'
      },
      nome_produto: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      data_hora_entrega: {
        type: Sequelize.DATE, // Em PostgreSQL, isso geralmente vira 'timestamp with time zone'
        allowNull: false
      },
      entregue: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      }
      // Não adicionamos createdAt e updatedAt porque seus models usam 'timestamps: false'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('item_entrega_fornecedor');
  }
};