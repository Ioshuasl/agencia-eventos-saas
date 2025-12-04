'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Criação da Tabela 'promotora_foto'
     * Armazena as fotos da galeria (Rosto e Corpo)
     */
    await queryInterface.createTable('promotora_foto', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      promotora_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'promotora', // Nome exato da tabela no banco
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE' // Se deletar a promotora, deleta as fotos automaticamente
      },
      url: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      tipo: {
        type: Sequelize.ENUM('ROSTO', 'CORPO'),
        allowNull: false
      }
      // OBS: Não incluí created_at/updated_at pois no seu Model 'PromotoraFoto' 
      // definimos timestamps: false. Se quiser rastrear data, avise para adicionar.
    });
  },

  async down(queryInterface, Sequelize) {
    /**
     * 1. Remove a tabela
     * 2. Remove o tipo ENUM criado pelo Postgres
     */
    await queryInterface.dropTable('promotora_foto');

    // Remove o tipo enum para evitar erro de "type already exists" ao rodar a migration novamente
    // O padrão do nome é "enum_nomeTabela_nomeColuna"
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_promotora_foto_tipo";');
  }
};