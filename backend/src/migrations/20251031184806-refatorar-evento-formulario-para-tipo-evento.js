'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      // --- ETAPA EVENTO ---

      // 1. Etapa 'addColumn' COMENTADA, pois a coluna já existe.
      /*
      await queryInterface.addColumn('evento', 'tipo_evento_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });
      */

      // 2. Preenche todos os eventos existentes com o ID 1
      //    (Onde 'tipo_evento_id' AINDA É NULL)
      console.log("Atualizando eventos existentes...");
      await queryInterface.bulkUpdate('evento', 
        { tipo_evento_id: 1 }, // Define 'tipo_evento_id' como 1
        { tipo_evento_id: null }, // Cláusula WHERE: apenas onde for nulo
        { transaction }
      );

      // 3. Altera a coluna para ser NOT NULL e adiciona a Chave Estrangeira
      console.log("Alterando coluna 'evento.tipo_evento_id' (adicionando FK e NOT NULL)...");
      await queryInterface.changeColumn('evento', 'tipo_evento_id', {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'tipo_evento', // Nome da tabela
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      }, { transaction });

      // 4. Remove a coluna antiga 'tipo_evento' (string)
      console.log("Removendo coluna antiga 'evento.tipo_evento'...");
      await queryInterface.removeColumn('evento', 'tipo_evento', { transaction });


      // --- ETAPA FORMULARIO ---

      // 1. Etapa 'addColumn' COMENTADA, pois a coluna já existe.
      /*
      await queryInterface.addColumn('formulario', 'tipo_evento_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
      }, { transaction });
      */

      // 2. Preenche todos os formulários existentes com o ID 1
      console.log("Atualizando formulários existentes...");
      await queryInterface.bulkUpdate('formulario', 
        { tipo_evento_id: 1 }, 
        { tipo_evento_id: null }, // Cláusula WHERE: apenas onde for nulo
        { transaction }
      );

      // 3. Altera a coluna para NOT NULL e adiciona a Chave Estrangeira
      console.log("Alterando coluna 'formulario.tipo_evento_id' (adicionando FK e NOT NULL)...");
      await queryInterface.changeColumn('formulario', 'tipo_evento_id', {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'tipo_evento', // Nome da tabela
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      }, { transaction });

      // 4. Remove a coluna antiga 'evento_id'
      console.log("Removendo coluna antiga 'formulario.evento_id'...");
      await queryInterface.removeColumn('formulario', 'evento_id', { transaction });


      // Se tudo deu certo, commita a transação
      await transaction.commit();
      console.log("Migration concluída com sucesso!");

    } catch (err) {
      // Se algo der errado, desfaz tudo
      await transaction.rollback();
      console.error("Erro na migration:", err);
      throw err;
    }
  },

  async down(queryInterface, Sequelize) {
    // A 'down' reverte os passos acima (para rollbacks)
    const transaction = await queryInterface.sequelize.transaction();
    try {
      console.log("Revertendo migration...");

      // --- REVERTE EVENTO ---
      console.log("Restaurando 'evento.tipo_evento'...");
      await queryInterface.addColumn('evento', 'tipo_evento', {
        type: Sequelize.STRING(100),
        allowNull: true,
      }, { transaction });
      
      console.log("Removendo 'evento.tipo_evento_id'...");
      // Remove a FK antes de remover a coluna
      await queryInterface.removeConstraint('evento', 'evento_tipo_evento_id_fkey', { transaction });
      await queryInterface.removeColumn('evento', 'tipo_evento_id', { transaction });


      // --- REVERTE FORMULARIO ---
      console.log("Restaurando 'formulario.evento_id'...");
      await queryInterface.addColumn('formulario', 'evento_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { // Restaura a referência antiga
          model: 'evento',
          key: 'id'
        }
      }, { transaction });
      
      console.log("Removendo 'formulario.tipo_evento_id'...");
      // Remove a FK antes de remover a coluna
      await queryInterface.removeConstraint('formulario', 'formulario_tipo_evento_id_fkey', { transaction });
      await queryInterface.removeColumn('formulario', 'tipo_evento_id', { transaction });

      await transaction.commit();
      console.log("Migration revertida com sucesso.");
    } catch (err) {
      await transaction.rollback();
      console.error("Erro ao reverter migration:", err);
      throw err;
    }
  }
};