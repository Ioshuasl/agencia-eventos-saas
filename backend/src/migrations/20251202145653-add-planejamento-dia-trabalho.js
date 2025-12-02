'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Usamos transaction para garantir que ou todas colunas são criadas, ou nenhuma (segurança)
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Adiciona Horário Início Previsto
      await queryInterface.addColumn(
        'dia_trabalho_promotora', // Nome da tabela
        'horario_inicio_previsto', // Nome da coluna
        {
          type: Sequelize.TIME,
          allowNull: false,
          // Default é obrigatório para linhas existentes não quebrarem
          defaultValue: '08:00:00' 
        },
        { transaction }
      );

      // 2. Adiciona Horário Fim Previsto
      await queryInterface.addColumn(
        'dia_trabalho_promotora',
        'horario_fim_previsto',
        {
          type: Sequelize.TIME,
          allowNull: false,
          defaultValue: '18:00:00'
        },
        { transaction }
      );

      // 3. Adiciona Permite Intervalo
      await queryInterface.addColumn(
        'dia_trabalho_promotora',
        'permite_intervalo',
        {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true
        },
        { transaction }
      );

      // 4. Adiciona Tempo de Intervalo (Minutos)
      await queryInterface.addColumn(
        'dia_trabalho_promotora',
        'tempo_intervalo_minutos',
        {
          type: Sequelize.INTEGER,
          allowNull: true,
          defaultValue: 60
        },
        { transaction }
      );

      await transaction.commit();

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // Remove na ordem inversa para manter organização
      await queryInterface.removeColumn('dia_trabalho_promotora', 'tempo_intervalo_minutos', { transaction });
      await queryInterface.removeColumn('dia_trabalho_promotora', 'permite_intervalo', { transaction });
      await queryInterface.removeColumn('dia_trabalho_promotora', 'horario_fim_previsto', { transaction });
      await queryInterface.removeColumn('dia_trabalho_promotora', 'horario_inicio_previsto', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};