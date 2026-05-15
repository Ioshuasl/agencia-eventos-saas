import 'dotenv/config';
import { Sequelize } from 'sequelize';

const env = process.env.NODE_ENV ?? 'development';

function createSequelize(): Sequelize {
  if (process.env.DATABASE_URL) {
    return new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: process.env.DB_LOGGING === 'true' ? console.log : false,
    });
  }

  return new Sequelize({
    dialect: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    database:
      env === 'test'
        ? (process.env.DB_NAME_TEST ?? 'oppus_test')
        : (process.env.DB_NAME ?? 'oppus'),
    username: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  });
}

const sequelize = createSequelize();

export default sequelize;
