require('dotenv').config();

// Debug para garantir que as variáveis estão chegando (aparecerá no console)
console.log(`[Config] Carregando configurações para o banco: ${process.env.DB_NAME}`);
console.log(`[Config] Usuário: ${process.env.DB_USER}`);

const config = {
  username: process.env.DB_USER,
  password: process.env.DB_PASS, // Verifique se no .env é DB_PASS ou DB_PASSWORD
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  dialect: 'postgres', // Hardcoded para garantir que o erro suma
  logging: false,      // Define como console.log se quiser ver o SQL
  define: {
    timestamps: true,
    underscored: true,
  },
};

module.exports = {
  development: config,
  test: config,       // Adicionado para evitar erro se o CLI rodar como 'test'
  production: config
};