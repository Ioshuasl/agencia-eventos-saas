'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * 1. Criação da Tabela 'recorrencia'
     */
    await queryInterface.createTable('recorrencia', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      descricao: {
        type: Sequelize.STRING,
        allowNull: false
      },
      // Intervalo numérico (ex: 5)
      intervalo_recorrencia: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      // Unidade de tempo (ex: 'dias', 'meses')
      unidade_tempo: {
        type: Sequelize.ENUM('dias', 'semanas', 'meses', 'anos'),
        allowNull: false,
        defaultValue: 'meses'
      },
      valor_base: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false
      },
      data_inicio: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      data_fim: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      total_ocorrencias: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      ativa: {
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

    /**
     * 2. Alteração da Tabela 'lancamento_financeiro'
     * Adiciona a FK recorrencia_id
     */
    await queryInterface.addColumn('lancamento_financeiro', 'recorrencia_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'recorrencia', // Nome da tabela referenciada
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL' // Importante: Se apagar a regra, mantém o histórico financeiro
    });
  },

  async down(queryInterface, Sequelize) {
    /**
     * Reverte na ordem inversa:
     * 1. Remove a coluna da tabela lancamento_financeiro
     * 2. Remove a tabela recorrencia
     * 3. Limpa o Enum (específico para Postgres para evitar sujeira)
     */
    await queryInterface.removeColumn('lancamento_financeiro', 'recorrencia_id');
    
    await queryInterface.dropTable('recorrencia');

    // Opcional: Remove o tipo ENUM criado pelo Postgres para evitar conflitos futuros
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_recorrencia_unidade_tempo";');
  }
};