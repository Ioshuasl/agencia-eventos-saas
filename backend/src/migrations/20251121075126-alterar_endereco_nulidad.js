'use strict';

// Exemplo: [timestamp]-tornar-endereco-opcional.js

module.exports = {
  /**
   * Aplica a migração: Remove a restrição NOT NULL dos campos opcionais do Endereço.
   */
  async up(queryInterface) {
    // 1. Tornar 'logradouro' opcional
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "logradouro" DROP NOT NULL;'
    );

    // 2. Tornar 'numero' opcional
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "numero" DROP NOT NULL;'
    );

    // 3. Tornar 'bairro' opcional
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "bairro" DROP NOT NULL;'
    );

    // 4. Tornar 'cep' opcional
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "cep" DROP NOT NULL;'
    );
  },

  /**
   * Reverte a migração: Adiciona a restrição NOT NULL de volta.
   */
  async down(queryInterface) {
    // 1. Reverter 'logradouro'
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "logradouro" SET NOT NULL;'
    );

    // 2. Reverter 'numero'
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "numero" SET NOT NULL;'
    );

    // 3. Reverter 'bairro'
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "bairro" SET NOT NULL;'
    );

    // 4. Reverter 'cep'
    await queryInterface.sequelize.query(
      'ALTER TABLE "endereco" ALTER COLUMN "cep" SET NOT NULL;'
    );
  }
};