'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    
    // Objeto com os valores padrão (todos true) para preencher usuários já existentes
    const configuracaoPadrao = {
      orcamento_aprovado: true,
      promotora_pre_selecionada: true,
      resumo_amanha_equipe: true,
      lembrete_contagem_regressiva: true,
      registro_ponto: true,
      relatorio_fechamento: true,
      financeiro_diario: true,
      financeiro_semanal: true,
      contas_vencidas: true
    };

    // Inicia a transação para segurança
    await queryInterface.sequelize.transaction(async (t) => {
      
      // Adiciona a coluna 'configuracao_notificacoes' na tabela 'usuario'
      await queryInterface.addColumn('usuario', 'configuracao_notificacoes', {
        type: Sequelize.JSONB, // JSONB é otimizado para Postgres (permite busca interna no JSON)
        allowNull: false,
        defaultValue: configuracaoPadrao, // O Postgres aplicará isso automaticamente aos registros existentes
      }, { transaction: t });

    });
  },

  async down(queryInterface, Sequelize) {
    // Reverte a alteração removendo a coluna
    await queryInterface.sequelize.transaction(async (t) => {
      
      await queryInterface.removeColumn('usuario', 'configuracao_notificacoes', { transaction: t });

    });
  }
};