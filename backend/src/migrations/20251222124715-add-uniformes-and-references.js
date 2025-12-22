'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Criação da tabela 'uniforme'
    await queryInterface.createTable('uniforme', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      nome: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      foto_url: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      parte_superior: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      parte_inferior: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      calcados: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      beleza_acessorios: {
        type: Sequelize.STRING(500),
        allowNull: true
      }
    });

    // 2. Adição do campo 'uniforme_id' em 'item_evento'
    await queryInterface.addColumn('item_evento', 'uniforme_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'uniforme',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // 3. Adição do campo 'uniforme_id' em 'evento_promotora'
    await queryInterface.addColumn('evento_promotora', 'uniforme_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'uniforme',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove as colunas primeiro devido às restrições de chave estrangeira
    await queryInterface.removeColumn('evento_promotora', 'uniforme_id');
    await queryInterface.removeColumn('item_evento', 'uniforme_id');
    
    // Deleta a tabela principal
    await queryInterface.dropTable('uniforme');
  }
};