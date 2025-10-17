'use strict';
const bcrypt = require('bcrypt');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const salt = await bcrypt.genSalt(10);
    const senhaHashJuliana = await bcrypt.hash('senhaSegura123', salt);
    const senhaHashBeatriz = await bcrypt.hash('outraSenha456', salt);
    const senhaHashCarla = await bcrypt.hash('melhorSenha789', salt);

    const enderecos = await queryInterface.bulkInsert('endereco', [
      {
        logradouro: 'Rua das Acácias',
        numero: '123',
        complemento: 'Apto 45',
        bairro: 'Jardim Florido',
        cidade: 'Aparecida de Goiânia',
        estado: 'GO',
        cep: '74900-111',
      },
      {
        logradouro: 'Avenida das Palmeiras',
        numero: '456',
        complemento: null,
        bairro: 'Centro',
        cidade: 'Aparecida de Goiânia',
        estado: 'GO',
        cep: '74900-222',
      },
      {
        logradouro: 'Alameda dos Jacarandás',
        numero: '789',
        complemento: 'Casa B',
        bairro: 'Parque das Nações',
        cidade: 'Aparecida de Goiânia',
        estado: 'GO',
        cep: '74900-333',
      },
    ], { returning: ['id'] });

    const promotoras = await queryInterface.bulkInsert('promotora', [
      {
        nome: 'Juliana Paiva',
        cpf: '111.222.333-44',
        instagram: '@jupaiva.promo',
        telefone: '62988887777',
        username: 'juliana.paiva',
        senha: senhaHashJuliana,
        possui_carro: true,
        possui_moto: false,
        tipo_chave_pix: 'CPF',
        chave_pix: '11122233344',
        endereco_id: enderecos[0].id,
      },
      {
        nome: 'Beatriz Costa',
        cpf: '222.333.444-55',
        instagram: '@biacosta.promo',
        telefone: '62977776666',
        username: 'beatriz.costa',
        senha: senhaHashBeatriz,
        possui_carro: false,
        possui_moto: true,
        tipo_chave_pix: 'EMAIL',
        chave_pix: 'beatriz.costa@email.com',
        endereco_id: enderecos[1].id,
      },
      {
        nome: 'Carla Martins',
        cpf: '333.444.555-66',
        instagram: '@carlamartins.promo',
        telefone: '62966665555',
        username: 'carla.martins',
        senha: senhaHashCarla,
        possui_carro: true,
        possui_moto: true,
        tipo_chave_pix: 'TELEFONE',
        chave_pix: '62966665555',
        endereco_id: enderecos[2].id,
      },
    ], { returning: ['id'] });
    
    // Associar promotoras a experiências
    const experiencias = await queryInterface.sequelize.query(
      "SELECT id, descricao FROM experiencia WHERE descricao IN ('Vendas de Varejo', 'Atendimento ao Cliente', 'Merchandising e Reposição', 'Demonstração de Produtos');",
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    const expMap = experiencias.reduce((acc, exp) => {
      acc[exp.descricao] = exp.id;
      return acc;
    }, {});
    
    await queryInterface.bulkInsert('promotora_experiencia', [
      { promotora_id: promotoras[0].id, experiencia_id: expMap['Vendas de Varejo'], tempo_em_meses: 24 },
      { promotora_id: promotoras[0].id, experiencia_id: expMap['Atendimento ao Cliente'], tempo_em_meses: 18 },
      { promotora_id: promotoras[1].id, experiencia_id: expMap['Merchandising e Reposição'], tempo_em_meses: 36 },
      { promotora_id: promotoras[2].id, experiencia_id: expMap['Demonstração de Produtos'], tempo_em_meses: 12 },
      { promotora_id: promotoras[2].id, experiencia_id: expMap['Vendas de Varejo'], tempo_em_meses: 48 },
    ], {});

  },

  async down (queryInterface, Sequelize) {
    // A ordem de deleção é a inversa da criação para respeitar as chaves estrangeiras
    await queryInterface.bulkDelete('promotora_experiencia', null, {});
    await queryInterface.bulkDelete('promotora', null, {});
    await queryInterface.bulkDelete('endereco', null, {});
  }
};