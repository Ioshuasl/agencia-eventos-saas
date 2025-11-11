// Em /migrations/XXXX-altera-campo-momento-para-jsonb.js

'use strict';
const { DataTypes } = require('sequelize');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (t) => {
      // 1. Remove o valor padrão (DEFAULT) antigo da coluna
      await queryInterface.sequelize.query(
        'ALTER TABLE "campo_formulario" ALTER COLUMN "momento_preenchimento" DROP DEFAULT;', 
        { transaction: t }
      );

      // 2. Altera o tipo da coluna para JSONB
      // Usamos a cláusula 'USING' com 'CASE' para converter os dados antigos
      await queryInterface.sequelize.query(`
        ALTER TABLE "campo_formulario"
        ALTER COLUMN "momento_preenchimento" TYPE JSONB
        USING CASE "momento_preenchimento"
          WHEN 'entrada' THEN '["entrada"]'::jsonb
          WHEN 'saida' THEN '["saida"]'::jsonb
          WHEN 'ambos' THEN '["entrada", "saida"]'::jsonb
          ELSE '["entrada", "meio", "saida"]'::jsonb
        END;
      `, { transaction: t });

      // 3. Define o novo valor DEFAULT para a coluna (agora como JSONB)
      await queryInterface.sequelize.query(`
        ALTER TABLE "campo_formulario"
        ALTER COLUMN "momento_preenchimento"
        SET DEFAULT '["entrada", "meio", "saida"]'::jsonb;
      `, { transaction: t });

      // 4. (Opcional, mas recomendado) Remove o tipo ENUM antigo que não é mais usado
      await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_campo_formulario_momento_preenchimento";',
        { transaction: t }
      );
    });
  },

  async down(queryInterface, Sequelize) {
    // A reversão (down) é complexa e pode perder dados (ex: 'meio')
    
    await queryInterface.sequelize.transaction(async (t) => {
      // 1. Recria o tipo ENUM antigo
      await queryInterface.sequelize.query(`
        CREATE TYPE "enum_campo_formulario_momento_preenchimento"
        AS ENUM ('entrada', 'saida', 'ambos');
      `, { transaction: t });

      // 2. Remove o DEFAULT de JSONB
      await queryInterface.sequelize.query(
        'ALTER TABLE "campo_formulario" ALTER COLUMN "momento_preenchimento" DROP DEFAULT;', 
        { transaction: t }
      );
      
      // 3. Altera o tipo de volta para ENUM (convertendo como melhor puder)
      await queryInterface.sequelize.query(`
        ALTER TABLE "campo_formulario"
        ALTER COLUMN "momento_preenchimento" 
        TYPE "enum_campo_formulario_momento_preenchimento"
        USING CASE 
          WHEN "momento_preenchimento" = '["entrada", "saida"]'::jsonb THEN 'ambos'::"enum_campo_formulario_momento_preenchimento"
          WHEN "momento_preenchimento" = '["entrada"]'::jsonb THEN 'entrada'::"enum_campo_formulario_momento_preenchimento"
          WHEN "momento_preenchimento" = '["saida"]'::jsonb THEN 'saida'::"enum_campo_formulario_momento_preenchimento"
          ELSE 'ambos'::"enum_campo_formulario_momento_preenchimento" -- Fallback
        END;
      `, { transaction: t });

      // 4. Restaura o DEFAULT antigo
      await queryInterface.sequelize.query(`
        ALTER TABLE "campo_formulario"
        ALTER COLUMN "momento_preenchimento"
        SET DEFAULT 'ambos'::"enum_campo_formulario_momento_preenchimento";
      `, { transaction: t });
    });
  }
};