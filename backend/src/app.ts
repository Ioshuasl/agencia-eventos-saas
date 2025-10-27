import express from 'express';
import dotenv from 'dotenv';
import sequelize from './config/database';
import allRoutes from './routes/index';
import cors from 'cors'

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

app.get('/api', (req, res) => {
  res.status(200).send('Hello World');
});

app.get('/api/health', (req, res) => {
  res.status(200).send('Servidor estável');
});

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