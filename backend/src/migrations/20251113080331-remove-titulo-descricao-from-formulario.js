// Ex: 'YYYYMMDDHHMMSS-remove-titulo-descricao-from-formulario.js'

'use strict';

module.exports = {
  // 'up' é executado quando você roda 'db:migrate'
  up: async (queryInterface, Sequelize) => {
    /**
     * Remove a coluna 'titulo' da tabela 'formulario'.
     */
    await queryInterface.removeColumn('formulario', 'titulo');
    
    /**
     * Remove a coluna 'descricao' da tabela 'formulario'.
     */
    await queryInterface.removeColumn('formulario', 'descricao');
  },

  // 'down' é executado quando você roda 'db:migrate:undo'
  down: async (queryInterface, Sequelize) => {
    /**
     * Adiciona a coluna 'titulo' de volta (para rollback).
     * (Baseado nas definições originais do seu FormularioModels.ts)
     */
    await queryInterface.addColumn('formulario', 'titulo', {
      type: Sequelize.STRING(150),
      allowNull: false, // Era NOT NULL
    });

    /**
     * Adiciona a coluna 'descricao' de volta (para rollback).
     */
    await queryInterface.addColumn('formulario', 'descricao', {
      type: Sequelize.TEXT,
      allowNull: true, // Era NULLable
    });
  }
};