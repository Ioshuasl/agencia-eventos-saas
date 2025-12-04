'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Adicionar foto_url em registro_ponto
    await queryInterface.addColumn('registro_ponto', 'foto_url', {
      type: Sequelize.STRING(255),
      allowNull: true, // Pode ser null (ex: registro automático ou saída sem foto)
      comment: 'URL da foto de verificação da promotora no momento do ponto'
    });

    // 2. Adicionar comprovante_url em ajuste_diaria
    await queryInterface.addColumn('ajuste_diaria', 'comprovante_url', {
      type: Sequelize.STRING(255),
      allowNull: true, // Null se for do tipo 'DESCONTO'
      comment: 'URL da foto do comprovante/nota fiscal para gastos extras'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('registro_ponto', 'foto_url');
    await queryInterface.removeColumn('ajuste_diaria', 'comprovante_url');
  }
};