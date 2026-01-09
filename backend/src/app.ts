// src/app.ts

import express from 'express';
import dotenv from 'dotenv';
import allRoutes from './routes/index';
import cors from 'cors';

dotenv.config();

const app = express();

// Configurações Básicas
app.use(express.json());
app.use(cors());

// Rotas de Health Check
app.get('/api', (req, res) => {
  res.status(200).send('Hello World');
});

app.get('/api/health', (req, res) => {
  res.status(200).send('Servidor estável');
});

// Rotas da Aplicação
app.use('/api', allRoutes);

// REMOVIDO: A lógica de sequelize.authenticate() e sync() foi movida para o server.ts
// para centralizar a inicialização em um único lugar.

export default app;