'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // ==========================================================
      // 1. ALTERAÇÕES NA TABELA 'EVENTO'
      // ==========================================================
      
      // usuario_id -> Agora Opcional
      await queryInterface.changeColumn('evento', 'usuario_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });

      // tipo_evento_id -> Agora Opcional
      await queryInterface.changeColumn('evento', 'tipo_evento_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });

      // data_inicio -> Agora Opcional
      await queryInterface.changeColumn('evento', 'data_inicio', {
        type: Sequelize.DATEONLY,
        allowNull: true,
      }, { transaction });

      // data_fim -> Agora Opcional (já era, mas garantindo)
      await queryInterface.changeColumn('evento', 'data_fim', {
        type: Sequelize.DATEONLY,
        allowNull: true,
      }, { transaction });

      // previsao_recebimento -> Agora Opcional
      await queryInterface.changeColumn('evento', 'previsao_recebimento', {
        type: Sequelize.DATE,
        allowNull: true,
      }, { transaction });

      // lucro -> Agora Opcional
      await queryInterface.changeColumn('evento', 'lucro', {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true,
      }, { transaction });

      // link_localizacao -> Agora Opcional
      await queryInterface.changeColumn('evento', 'link_localizacao', {
        type: Sequelize.STRING(500),
        allowNull: true,
      }, { transaction });

      // local_evento -> Agora Opcional
      await queryInterface.changeColumn('evento', 'local_evento', {
        type: Sequelize.STRING(255),
        allowNull: true,
      }, { transaction });

      // cidade_evento -> Agora Opcional
      await queryInterface.changeColumn('evento', 'cidade_evento', {
        type: Sequelize.STRING(100),
        allowNull: true,
      }, { transaction });

      // uf_evento -> Agora Opcional
      await queryInterface.changeColumn('evento', 'uf_evento', {
        type: Sequelize.STRING(2),
        allowNull: true,
      }, { transaction });


      // ==========================================================
      // 2. ALTERAÇÕES NA TABELA 'ITEM_EVENTO'
      // ==========================================================

      // data -> Agora Opcional
      await queryInterface.changeColumn('item_evento', 'data', {
        type: Sequelize.DATEONLY,
        allowNull: true,
      }, { transaction });

      // descricao -> Agora Opcional
      await queryInterface.changeColumn('item_evento', 'descricao', {
        type: Sequelize.STRING(500),
        allowNull: true,
      }, { transaction });

      // tipo_unidade -> Agora Opcional
      await queryInterface.changeColumn('item_evento', 'tipo_unidade', {
        type: Sequelize.STRING(500),
        allowNull: true,
      }, { transaction });

      // quantidade -> Agora Opcional
      await queryInterface.changeColumn('item_evento', 'quantidade', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });

      // valor_total -> Agora Opcional
      await queryInterface.changeColumn('item_evento', 'valor_total', {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true,
      }, { transaction });

      // uniforme_id -> Agora Opcional
      await queryInterface.changeColumn('item_evento', 'uniforme_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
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
      // REVERTER ALTERAÇÕES (Tornar Obrigatório novamente)
      // Nota: Isso pode falhar se já existirem dados nulos no banco.
      
      // Reverter ItemEvento
      await queryInterface.changeColumn('item_evento', 'descricao', { type: Sequelize.STRING(500), allowNull: false }, { transaction });
      await queryInterface.changeColumn('item_evento', 'tipo_unidade', { type: Sequelize.STRING(500), allowNull: false }, { transaction });
      await queryInterface.changeColumn('item_evento', 'quantidade', { type: Sequelize.INTEGER, allowNull: false }, { transaction });

      // Reverter Evento
      await queryInterface.changeColumn('evento', 'usuario_id', { type: Sequelize.INTEGER, allowNull: false }, { transaction });
      await queryInterface.changeColumn('evento', 'data_inicio', { type: Sequelize.DATEONLY, allowNull: false }, { transaction });
      // Nota: O tipo_evento_id tinha defaultValue: 1, idealmente deveria ser restaurado se necessário, mas aqui focamos no allowNull.
      
      await transaction.commit();

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};