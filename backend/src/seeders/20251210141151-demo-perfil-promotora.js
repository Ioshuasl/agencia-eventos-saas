'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Insere os perfis solicitados na tabela 'perfil_promotora'
    await queryInterface.bulkInsert('perfil_promotora', [
      { nome: 'Modelo - Mulher' },
      { nome: 'Modelo - Homem' },
      { nome: 'Perfil A - Recepção' },
      { nome: 'Perfil B - Panfletagem' },
      { nome: 'Perfil C - Semáforo' },
      { nome: 'Perfil D - Enem' },
      { nome: 'Promotor Homem - Staff' },
      { nome: 'Lista Negra - Não trabalhar' }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    // Remove todos os registros da tabela caso precise desfazer o seed
    // Nota: O 'null' no segundo argumento indica que não há cláusula WHERE (deleta tudo)
    await queryInterface.bulkDelete('perfil_promotora', null, {});
  }
};