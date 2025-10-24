'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {

    // 1. Insere os endereços (sem dependências)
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

    // 2. Insere as categorias (sem dependências)
    const categorias = await queryInterface.bulkInsert('categoria_fornecedor', [
      { nome: 'Bebidas' },
      { nome: 'Som e Iluminação' },
      { nome: 'Buffet' },
      { nome: 'Decoração' },
    ], { returning: ['id'] });

    // 3. Insere os fornecedores (depende de endereço e categoria)
    //    E obtém os IDs dos fornecedores para usar nos produtos
    const fornecedores = await queryInterface.bulkInsert('fornecedor', [
      {
        nome: 'Distribuidora de Bebidas Central',
        cnpj: '44.555.666/0001-77',
        telefone: '6236667777',
        endereco_id: enderecos[0].id,
        categoriaFornecedor_id: categorias[0].id, // Categoria 'Bebidas'
      },
      {
        nome: 'Luz & Som Produções',
        cnpj: '55.666.777/0001-88',
        telefone: '6237778888',
        endereco_id: enderecos[1].id,
        categoriaFornecedor_id: categorias[1].id, // Categoria 'Som e Iluminação'
      },
    ], { returning: ['id'] }); // Retorna os IDs dos fornecedores

    // 4. Insere os produtos (depende dos fornecedores)
    await queryInterface.bulkInsert('produto_fornecedor', [
      // Produtos do Fornecedor 1 (Bebidas)
      {
        nome_produto: 'Cerveja Pilsen (Caixa 12 unid.)',
        categoria_produto: 'Cerveja',
        valor_unitario: 45.00,
        fornecedor_id: fornecedores[0].id,
      },
      {
        nome_produto: 'Refrigerante 2L (Fardo 6 unid.)',
        categoria_produto: 'Não alcoólico',
        valor_unitario: 50.00,
        fornecedor_id: fornecedores[0].id,
      },
      // Produtos do Fornecedor 2 (Som e Iluminação)
      {
        nome_produto: 'Caixa de Som Ativa (Diária)',
        categoria_produto: 'Som',
        valor_unitario: 250.00,
        fornecedor_id: fornecedores[1].id,
      },
      {
        nome_produto: 'Canhão de Luz LED PAR (Diária)',
        categoria_produto: 'Iluminação',
        valor_unitario: 80.00,
        fornecedor_id: fornecedores[1].id,
      },
    ], {});
  },

  async down(queryInterface, Sequelize) {
    // Remove na ordem inversa da criação para respeitar as Foreign Keys

    // 1. Remove os produtos
    await queryInterface.bulkDelete('produto_fornecedor', null, {});

    // 2. Remove os fornecedores
    await queryInterface.bulkDelete('fornecedor', null, {});

    // 3. Remove as categorias
    await queryInterface.bulkDelete('categoria_fornecedor', null, {});

    // 4. Remove os endereços
    await queryInterface.bulkDelete('endereco', null, {});
  }
};