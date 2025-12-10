'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Criar tabela de Perfil de Promotora
      await queryInterface.createTable('perfil_promotora', {
        id: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER
        },
        nome: {
          type: Sequelize.STRING(100),
          allowNull: false,
          unique: true
        }
      }, { transaction });

      // 2. Criar tabela Pivô (Promotora <-> Perfil)
      await queryInterface.createTable('promotora_perfil', {
        promotora_id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          allowNull: false,
          references: {
            model: 'promotora', // Nome da tabela existente
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        },
        perfil_id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          allowNull: false,
          references: {
            model: 'perfil_promotora', // Nome da tabela criada acima
            key: 'id'
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE'
        }
      }, { transaction });

      // 3. Adicionar coluna 'situacao' na tabela Promotora
      await queryInterface.addColumn('promotora', 'situacao', {
        type: Sequelize.ENUM('ATIVO', 'INATIVO'),
        allowNull: false,
        defaultValue: 'ATIVO'
      }, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Remover coluna 'situacao'
      await queryInterface.removeColumn('promotora', 'situacao', { transaction });
      
      // Nota: Em Postgres, remover a coluna ENUM não remove o tipo customizado criado automaticamente.
      // O comando abaixo limpa o tipo "enum_promotora_situacao" para evitar conflitos se rodar a migration novamente.
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_promotora_situacao";', { transaction });

      // 2. Remover tabela Pivô
      await queryInterface.dropTable('promotora_perfil', { transaction });

      // 3. Remover tabela de Perfil
      await queryInterface.dropTable('perfil_promotora', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};