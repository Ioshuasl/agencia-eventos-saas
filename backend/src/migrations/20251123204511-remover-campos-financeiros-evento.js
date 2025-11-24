'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Inicia uma transação para garantir que todas as colunas sejam removidas juntas ou nenhuma seja.
    await queryInterface.sequelize.transaction(async (t) => {
      
      // 1. Remove a coluna 'valor_recebido'
      await queryInterface.removeColumn('evento', 'valor_recebido', { transaction: t });

      // 2. Remove a coluna 'valor_promotoras'
      await queryInterface.removeColumn('evento', 'valor_promotoras', { transaction: t });

      // 3. Remove a coluna 'previsao_pagamento'
      await queryInterface.removeColumn('evento', 'previsao_pagamento', { transaction: t });
    });
  },

  async down(queryInterface, Sequelize) {
    // O método down deve reverter as alterações, recriando as colunas caso a migration seja desfeita.
    await queryInterface.sequelize.transaction(async (t) => {
      
      // 1. Recria a coluna 'valor_recebido'
      await queryInterface.addColumn('evento', 'valor_recebido', {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true, // Era nullable no model original
      }, { transaction: t });

      // 2. Recria a coluna 'valor_promotoras'
      await queryInterface.addColumn('evento', 'valor_promotoras', {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: true, // Era nullable no model original
      }, { transaction: t });

      // 3. Recria a coluna 'previsao_pagamento'
      await queryInterface.addColumn('evento', 'previsao_pagamento', {
        type: Sequelize.DATE,
        allowNull: true, // Era nullable no model original
      }, { transaction: t });
    });
  }
};