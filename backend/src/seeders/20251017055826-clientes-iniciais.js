'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // 1. Insere os endereços primeiro e obtém seus IDs de retorno
    const enderecos = await queryInterface.bulkInsert('endereco', [
      {
        logradouro: 'Avenida Anhanguera',
        numero: '1000',
        complemento: 'Sala 10',
        bairro: 'Setor Central',
        cidade: 'Goiânia',
        estado: 'GO',
        cep: '74000111',
      },
      {
        logradouro: 'Rua das Flores',
        numero: '500',
        complemento: null,
        bairro: 'Jardim América',
        cidade: 'Goiânia',
        estado: 'GO',
        cep: '74255000',
      },
      {
        logradouro: 'Praça Cívica',
        numero: 'S/N',
        complemento: 'Palácio do Governo',
        bairro: 'Setor Central',
        cidade: 'Goiânia',
        estado: 'GO',
        cep: '74003010',
      },
    ], { returning: ['id'] }); // A opção 'returning' é crucial para obter os IDs

    // 2. Associa os IDs dos endereços aos clientes e insere os clientes
    await queryInterface.bulkInsert('cliente', [
      {
        nome_fantasia: 'Empresa Alpha',
        razao_social: 'Alpha Soluções LTDA',
        cnpj: '11.222.333/0001-44',
        telefone_empresa: '6233334444',
        representante: 'Carlos Silva',
        cpf_representante: '11122233344',
        telefone_representante: '62988887777',
        endereco_id: enderecos[0].id, // Associa o primeiro endereço criado
      },
      {
        nome_fantasia: 'Comércio Beta',
        razao_social: 'Beta Comércio e Varejo S.A.',
        cnpj: '22.333.444/0001-55',
        telefone_empresa: '6234445555',
        representante: 'Ana Souza',
        cpf_representante: '22233344455',
        telefone_representante: '62977776666',
        endereco_id: enderecos[1].id, // Associa o segundo endereço criado
      },
      {
        nome_fantasia: 'Serviços Gama',
        razao_social: 'Gama Serviços Gerais',
        cnpj: '33.444.555/0001-66',
        telefone_empresa: '6235556666',
        representante: 'Pedro Martins',
        cpf_representante: '33344455566',
        telefone_representante: '62966665555',
        endereco_id: enderecos[2].id, // Associa o terceiro endereço criado
      },
    ], {});
  },

  async down (queryInterface, Sequelize) {
    // Para desfazer, removemos primeiro os clientes e depois os endereços
    // para respeitar a restrição da chave estrangeira (ON DELETE RESTRICT).
    await queryInterface.bulkDelete('cliente', null, {});
    // Aqui seria ideal deletar apenas os endereços criados por este seed,
    // mas para um ambiente de teste, deletar todos é aceitável.
    await queryInterface.bulkDelete('endereco', null, {});
  }
};