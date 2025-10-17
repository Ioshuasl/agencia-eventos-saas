'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // 1. Insere os endereços primeiro e obtém seus IDs de retorno
    const enderecos = await queryInterface.bulkInsert('endereco', [
      {
        logradouro: 'Avenida das Bebidas',
        numero: '789',
        complemento: 'Galpão A',
        bairro: 'Polo Industrial',
        cidade: 'Aparecida de Goiânia',
        estado: 'GO',
        cep: '74900-100',
      },
      {
        logradouro: 'Rua dos Equipamentos',
        numero: '1010',
        complemento: null,
        bairro: 'Setor de Oficinas',
        cidade: 'Goiânia',
        estado: 'GO',
        cep: '74500-200',
      },
    ], { returning: ['id'] });

    // 2. Associa os IDs dos endereços aos fornecedores e os insere
    await queryInterface.bulkInsert('fornecedor', [
      {
        nome: 'Distribuidora de Bebidas Central',
        cnpj: '44.555.666/0001-77',
        telefone: '6236667777',
        endereco_id: enderecos[0].id,
      },
      {
        nome: 'Luz & Som Produções',
        cnpj: '55.666.777/0001-88',
        telefone: '6237778888',
        endereco_id: enderecos[1].id,
      },
    ], {});
  },

  async down (queryInterface, Sequelize) {
    // Para desfazer, removemos os fornecedores e depois os endereços
    await queryInterface.bulkDelete('fornecedor', null, {});
    await queryInterface.bulkDelete('endereco', null, {});
  }
};