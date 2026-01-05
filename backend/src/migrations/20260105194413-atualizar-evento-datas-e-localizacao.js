'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Adicionando as novas colunas de localização
    await queryInterface.addColumn('evento', 'local_evento', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });

    await queryInterface.addColumn('evento', 'cidade_evento', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });

    await queryInterface.addColumn('evento', 'uf_evento', {
      type: Sequelize.STRING(2),
      allowNull: true,
    });

    /**
     * 2. Alterando os tipos de data_inicio e data_fim para DATEONLY (apenas data).
     * No PostgreSQL, se houver dados, o Sequelize tentará converter automaticamente.
     */
    await queryInterface.changeColumn('evento', 'data_inicio', {
      type: Sequelize.DATEONLY,
      allowNull: false,
    });

    await queryInterface.changeColumn('evento', 'data_fim', {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    // Revertendo as alterações (importante para manter o controle de versão)
    
    // 1. Voltando as datas para TIMESTAMP (DATE no Sequelize)
    await queryInterface.changeColumn('evento', 'data_inicio', {
      type: Sequelize.DATE,
      allowNull: false,
    });

    await queryInterface.changeColumn('evento', 'data_fim', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    // 2. Removendo as colunas de localização
    await queryInterface.removeColumn('evento', 'local_evento');
    await queryInterface.removeColumn('evento', 'cidade_evento');
    await queryInterface.removeColumn('evento', 'uf_evento');
  }
};