'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('mensagem_templates', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      tipo: {
        type: Sequelize.STRING,
        allowNull: false
      },
      // NOVO: Permite ter vários templates para o mesmo tipo (ex: 'promotora', 'equipe', 'promotora_agora')
      variante: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'padrao'
      },
      nome: { // Nome amigável para exibir no front (ex: "Aviso Equipe")
        type: Sequelize.STRING,
        allowNull: false
      },
      conteudo: {
        type: Sequelize.TEXT,
        allowNull: false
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

    // Garante que não teremos duplicidade de variante para o mesmo tipo
    await queryInterface.addConstraint('mensagem_templates', {
      fields: ['tipo', 'variante'],
      type: 'unique',
      name: 'unique_template_tipo_variante'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('mensagem_templates');
  }
};