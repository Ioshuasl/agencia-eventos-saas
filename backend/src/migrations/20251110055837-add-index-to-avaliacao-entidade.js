'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Adiciona o índice composto
    await queryInterface.addIndex(
      'avaliacao', // Nome da tabela
      ['entidade_tipo', 'entidade_id'], // Colunas no índice
      {
        name: 'idx_avaliacao_entidade_tipo_id' // Um nome para o índice
      }
    );
  },

  async down(queryInterface, Sequelize) {
    // Remove o índice se precisarmos reverter (rollback)
    await queryInterface.removeIndex(
      'avaliacao',
      'idx_avaliacao_entidade_tipo_id' // O mesmo nome do índice
    );
  }
};