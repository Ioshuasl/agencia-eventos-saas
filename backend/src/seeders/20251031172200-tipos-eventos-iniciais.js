'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * Função 'up' é executada quando você roda o seeder.
   * Insere os dados no banco.
   */
  async up(queryInterface, Sequelize) {
    const tiposEvento = [
      {
        nome: 'Ação de PDV',
        ativo: true,
      },
      {
        nome: 'Feira Corporativa',
        ativo: true,
      },
      {
        nome: 'Evento Esportivo',
        ativo: true,
      },
      {
        nome: 'Lançamento de Produto',
        ativo: true,
      },
      {
        nome: 'Treinamento de Equipe',
        ativo: true,
      },
      {
        nome: 'Blitz Promocional',
        ativo: true,
      },
      {
        nome: 'Evento Híbrido',
        ativo: true,
      },
    ];

    try {
      // Insere todos os tipos de evento na tabela 'tipo_evento'
      await queryInterface.bulkInsert('tipo_evento', tiposEvento, {});
    } catch (error) {
      console.error('Erro ao inserir tipos de evento:', error);
    }
  },

  /**
   * Função 'down' é executada quando você precisa reverter o seeder.
   * Remove os dados que foram inseridos.
   */
  async down(queryInterface, Sequelize) {
    // Lista de nomes que foram inseridos acima
    const nomesParaDeletar = [
      'Ação de PDV',
      'Feira Corporativa',
      'Evento Esportivo',
      'Lançamento de Produto',
      'Treinamento de Equipe',
      'Blitz Promocional',
      'Evento Híbrido',
    ];

    try {
      // Deleta apenas os registros que este seeder criou
      await queryInterface.bulkDelete('tipo_evento', {
        nome: nomesParaDeletar,
      }, {});
    } catch (error) {
      console.error('Erro ao deletar tipos de evento:', error);
    }
  },
};