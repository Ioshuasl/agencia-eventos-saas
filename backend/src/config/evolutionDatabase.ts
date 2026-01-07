// src/config/evolutionDatabase.ts
import { Sequelize } from 'sequelize';

// Carregamento das configurações via variáveis de ambiente
const host = process.env.EVO_DB_HOST;
const port = Number(process.env.EVO_DB_PORT);
const user = process.env.EVO_DB_USER;
const pass = process.env.EVO_DB_PASS;
const dbName = process.env.EVO_DB_NAME;

// Validação simples para garantir que as variáveis existam
if (!host || !port || !user || !pass || !dbName) {
  console.warn("⚠️ [EvolutionDatabase] Variáveis de conexão externa não foram totalmente definidas no .env.");
}

const evoSequelize = new Sequelize(dbName || '', user || '', pass || '', {
  host: host,
  port: port,
  dialect: 'postgres',
  logging: false, // Mantém o console limpo para melhor performance
  dialectOptions: {
    // Dependendo da configuração do seu VPS, pode ser necessário habilitar SSL 
    // se a conexão externa exigir. Caso contrário, mantenha desativado.
    /*
    ssl: {
      require: true,
      rejectUnauthorized: false
    }
    */
  },
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

export default evoSequelize;