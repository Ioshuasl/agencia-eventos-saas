'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // 1. Adicionar uma coluna temporária para receber os números
      await queryInterface.addColumn('promotora', 'manequim_temp', {
        type: Sequelize.INTEGER,
        allowNull: true, // Temporariamente null até migrarmos os dados
      }, { transaction });

      // 2. Migrar os dados existentes (Mapeamento: P=38, M=40, G=42)
      // AJUSTE OS NÚMEROS AQUI CONFORME A PREFERÊNCIA DA CLIENTE
      await queryInterface.sequelize.query(`
        UPDATE promotora 
        SET manequim_temp = CASE 
          WHEN manequim::text = 'P' THEN 38
          WHEN manequim::text = 'M' THEN 40
          WHEN manequim::text = 'G' THEN 42
          ELSE 38 -- Valor padrão caso haja algo estranho, ou null
        END
      `, { transaction });

      // 3. Remover a coluna antiga (ENUM)
      await queryInterface.removeColumn('promotora', 'manequim', { transaction });

      // 4. (Apenas Postgres) Dropar o TYPE ENUM que o Sequelize criou automaticamente
      // O nome padrão costuma ser "enum_tabela_coluna"
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_promotora_manequim";', { transaction });

      // 5. Renomear a coluna temporária para o nome oficial
      await queryInterface.renameColumn('promotora', 'manequim_temp', 'manequim', { transaction });

      // 6. Definir a coluna como Não Nula (se for obrigatório)
      await queryInterface.changeColumn('promotora', 'manequim', {
        type: Sequelize.INTEGER,
        allowNull: false,
      }, { transaction });

      await transaction.commit();

    } catch (error) {
      await transaction.rollback();
      console.error('Erro na migração:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // PROCESSO REVERSO (Caso precise desfazer)
      
      // 1. Criar coluna temporária como VARCHAR (para simular o ENUM depois)
      await queryInterface.addColumn('promotora', 'manequim_old', {
        type: Sequelize.STRING,
      }, { transaction });

      // 2. Voltar números para letras (Lógica inversa aproximada)
      await queryInterface.sequelize.query(`
        UPDATE promotora 
        SET manequim_old = CASE 
          WHEN manequim <= 38 THEN 'P'
          WHEN manequim > 38 AND manequim <= 40 THEN 'M'
          ELSE 'G'
        END
      `, { transaction });

      // 3. Remover coluna Integer
      await queryInterface.removeColumn('promotora', 'manequim', { transaction });

      // 4. Renomear de volta e converter para ENUM
      await queryInterface.renameColumn('promotora', 'manequim_old', 'manequim', { transaction });
      
      // Nota: Recriar o ENUM exato via queryInterface pode ser complexo no down, 
      // geralmente reverter para STRING é mais seguro em emergências.
      
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }
};