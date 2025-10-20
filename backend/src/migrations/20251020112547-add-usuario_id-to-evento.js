'use strict';
const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // Etapa 1: Adicionar a coluna, mas PERMITINDO nulos (allowNull: true)
      // Isso é temporário para que o banco não reclame das linhas existentes.
      await queryInterface.addColumn(
        'evento', // Nome da tabela
        'usuario_id', // Nova coluna
        {
          type: DataTypes.INTEGER,
          allowNull: true, // Temporariamente permite nulos
          references: {
            model: 'usuario', // Nome da tabela 'usuario' (verifique se é 'usuario' ou 'usuarios')
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL', // Se um usuário for deletado, o evento fica sem usuário
        },
        { transaction }
      );

      // Etapa 2: Atualizar todas as linhas existentes
      // Precisamos dar um valor padrão a todos os eventos que já existem.
      // 
      // !! MUITO IMPORTANTE !!
      // Troque o '1' abaixo por um 'id' de um usuário que REALMENTE EXISTA na sua tabela 'usuario'.
      // Pode ser o seu usuário admin/teste.
      await queryInterface.bulkUpdate(
        'evento',
        { usuario_id: 1 }, // O valor que será preenchido
        { usuario_id: null }, // Onde (em todas as linhas que acabamos de criar)
        { transaction }
      );

      // Etapa 3: Alterar a coluna para NÃO PERMITIR nulos (allowNull: false)
      // Agora que todas as linhas têm um valor, podemos aplicar a regra 'NOT NULL'.
      await queryInterface.changeColumn(
        'evento',
        'usuario_id',
        {
          type: DataTypes.INTEGER,
          allowNull: false, // Agora aplicamos a regra
        },
        { transaction }
      );

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  async down(queryInterface, Sequelize) {
    // O 'down' simplesmente remove a coluna
    await queryInterface.removeColumn('evento', 'usuario_id');
  }
};