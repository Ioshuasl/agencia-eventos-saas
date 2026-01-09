// src/server.ts

import app from './app';
import dotenv from 'dotenv';
import sequelize from './config/database';
import PdfService from './services/PdfService';
import { initNotificacaoEventoCron } from './cron/notificacaoEventoCron';

dotenv.config();

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // 1. Conecta no Banco de Dados
    await sequelize.authenticate();
    console.log('✅ Banco de dados conectado com sucesso!');

    // 3. Inicia Cron Jobs
    initNotificacaoEventoCron();
    console.log('⏰ Cron jobs iniciados.');

    // 4. Sobe o Servidor Express
    app.listen(PORT, () => {
      console.log(`🚀 Servidor rodando na porta ${PORT}`);
      
      // 5. MÁGICA DE PERFORMANCE (Warm Up)
      // Dispara o navegador em background para estar pronto no primeiro clique
      PdfService.warmUp(); 
    });

  } catch (error) {
    console.error('❌ Erro fatal ao iniciar o servidor:', error);
    process.exit(1); // Encerra o processo com erro para o Docker/PM2 reiniciar se necessário
  }
};

startServer();