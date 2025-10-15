'use strict';
const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface, Sequelize) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin@123', salt);

    // 1. Insere o usuário administrador na tabela 'usuario'
    // A opção { returning: ['id'] } só funciona bem no PostgreSQL,
    // então vamos buscar o usuário logo em seguida de uma forma mais universal.
    await queryInterface.bulkInsert('usuario', [{
      nome: 'Admin Admin',
      cpf: '11122233344',
      email: 'admin@email.com.br',
      username: 'admin',
      senha: hashedPassword,
      created_at: new Date(),
      updated_at: new Date(),
    }], {});

    // 2. Busca o ID do usuário administrador que acabamos de criar
    const [[adminUser]] = await queryInterface.sequelize.query(
      `SELECT id from "usuario" WHERE "username" = 'admin'`
    );
    if (!adminUser) {
      console.error('Seed falhou: usuário admin não encontrado após a criação.');
      return;
    }

    // 3. Busca os IDs de TODAS as permissões existentes na tabela 'permissoes'
    const [permissoes] = await queryInterface.sequelize.query(
      'SELECT id from "permissoes"'
    );
    if (!permissoes || permissoes.length === 0) {
      console.warn('Seed de Admin: Nenhuma permissão encontrada para associar. Verifique se o seed de permissões já foi executado.');
      return;
    }

    // 4. Prepara os dados para a tabela de junção 'usuario_permissao'
    const permissoesParaAssociar = permissoes.map(permissao => ({
      usuario_id: adminUser.id,
      permissao_id: permissao.id,
    }));

    // 5. Insere todas as associações na tabela 'usuario_permissao'
    await queryInterface.bulkInsert('usuario_permissao', permissoesParaAssociar, {});
  },

  async down(queryInterface, Sequelize) {
    // Para desfazer, precisamos primeiro remover as permissões e depois o usuário
    
    // 1. Busca o ID do usuário administrador
    const [[adminUser]] = await queryInterface.sequelize.query(
      `SELECT id from "usuario" WHERE "username" = 'admin'`
    );

    // 2. Se o usuário existir, remove todas as suas associações da tabela de permissões
    if (adminUser) {
      await queryInterface.bulkDelete('usuario_permissao', {
        usuario_id: adminUser.id
      }, {});
    }

    // 3. Remove o usuário administrador da tabela 'usuario'
    await queryInterface.bulkDelete('usuario', {
      username: 'admin'
    }, {});
  }
};