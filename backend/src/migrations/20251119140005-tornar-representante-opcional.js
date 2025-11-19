// [timestamp]-tornar-representante-opcional.js

module.exports = {
  /**
   * Aplica a migração: Remove a restrição NOT NULL dos campos do representante.
   */
  async up(queryInterface) {
    // 1. Tornar 'representante' opcional (permitir NULL)
    await queryInterface.sequelize.query(
      'ALTER TABLE "cliente" ALTER COLUMN "representante" DROP NOT NULL;'
    );

    // 2. Tornar 'telefone_representante' opcional (permitir NULL)
    await queryInterface.sequelize.query(
      'ALTER TABLE "cliente" ALTER COLUMN "telefone_representante" DROP NOT NULL;'
    );
  },

  /**
   * Reverte a migração: Adiciona a restrição NOT NULL de volta aos campos do representante.
   * IMPORTANTE: A reversão falhará se houver linhas com valores NULL na coluna.
   */
  async down(queryInterface) {
    // 1. Reverter 'representante' (adicionar NOT NULL)
    await queryInterface.sequelize.query(
      'ALTER TABLE "cliente" ALTER COLUMN "representante" SET NOT NULL;'
    );

    // 2. Reverter 'telefone_representante' (adicionar NOT NULL)
    await queryInterface.sequelize.query(
      'ALTER TABLE "cliente" ALTER COLUMN "telefone_representante" SET NOT NULL;'
    );
  }
};