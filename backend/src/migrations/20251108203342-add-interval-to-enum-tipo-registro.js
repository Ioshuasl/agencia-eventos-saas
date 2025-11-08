'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Adiciona os novos valores ao ENUM 'enum_registro_ponto_tipo_registro' no PostgreSQL.
     */
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_registro_ponto_tipo_registro" ADD VALUE IF NOT EXISTS 'InicioIntervalo';`
    );
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_registro_ponto_tipo_registro" ADD VALUE IF NOT EXISTS 'FimIntervalo';`
    );
  },

  async down(queryInterface, Sequelize) {
    /**
     * Reverter um ENUM no PostgreSQL é um processo complexo e destrutivo,
     * pois não é possível remover valores de um ENUM existente facilmente.
     * Esta função 'down' é deixada vazia intencionalmente para evitar perda de dados.
     * O ideal é fazer um backup antes de rodar a migração 'up'.
     */
    console.log(
      'Reverter esta migração (remover valores de ENUM) não é suportado automaticamente.'
    );
    return Promise.resolve();
  },
};