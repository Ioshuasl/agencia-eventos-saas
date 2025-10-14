import express from 'express';
import dotenv from 'dotenv';
import sequelize from './config/database';
import allRoutes from './routes/index';

dotenv.config();

const app = express();
app.use(express.json());

app.use('/api', allRoutes);

sequelize.authenticate()
  .then(() => {
    console.log('Banco conectado!');
    return sequelize.sync({ alter: true });
  })
  .then(() => {
    console.log('Modelos sincronizados com o banco de dados!');
  })
  .catch((err: any) => {
    console.error('Erro ao conectar ou sincronizar o banco:', err);
  });

export default app;