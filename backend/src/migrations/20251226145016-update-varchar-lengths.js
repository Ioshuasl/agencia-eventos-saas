'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Tabela: promotora
    await queryInterface.changeColumn('promotora', 'cpf', { type: Sequelize.STRING(150), allowNull: false });
    await queryInterface.changeColumn('promotora', 'telefone', { type: Sequelize.STRING(150), allowNull: false });
    await queryInterface.changeColumn('promotora', 'instagram', { type: Sequelize.STRING(150), allowNull: false });
    await queryInterface.changeColumn('promotora', 'username', { type: Sequelize.STRING(150), allowNull: false });

    // Tabela: endereco
    await queryInterface.changeColumn('endereco', 'numero', { type: Sequelize.STRING(150), allowNull: true });
    await queryInterface.changeColumn('endereco', 'complemento', { type: Sequelize.STRING(150), allowNull: true });
    await queryInterface.changeColumn('endereco', 'bairro', { type: Sequelize.STRING(150), allowNull: true });
    await queryInterface.changeColumn('endereco', 'cidade', { type: Sequelize.STRING(150), allowNull: false });
    await queryInterface.changeColumn('endereco', 'estado', { type: Sequelize.STRING(150), allowNull: false });
    await queryInterface.changeColumn('endereco', 'cep', { type: Sequelize.STRING(150), allowNull: true });
  },

  async down(queryInterface, Sequelize) {
    // Reverter para os tamanhos originais caso precise dar rollback
    await queryInterface.changeColumn('promotora', 'cpf', { type: Sequelize.STRING(20), allowNull: false });
    await queryInterface.changeColumn('promotora', 'telefone', { type: Sequelize.STRING(20), allowNull: false });
    await queryInterface.changeColumn('promotora', 'instagram', { type: Sequelize.STRING(20), allowNull: false });
    await queryInterface.changeColumn('promotora', 'username', { type: Sequelize.STRING(100), allowNull: false });

    await queryInterface.changeColumn('endereco', 'numero', { type: Sequelize.STRING(10), allowNull: true });
    await queryInterface.changeColumn('endereco', 'complemento', { type: Sequelize.STRING(100), allowNull: true });
    await queryInterface.changeColumn('endereco', 'bairro', { type: Sequelize.STRING(100), allowNull: true });
    await queryInterface.changeColumn('endereco', 'cidade', { type: Sequelize.STRING(100), allowNull: false });
    await queryInterface.changeColumn('endereco', 'estado', { type: Sequelize.STRING(2), allowNull: false });
    await queryInterface.changeColumn('endereco', 'cep', { type: Sequelize.STRING(15), allowNull: true });
  }
};