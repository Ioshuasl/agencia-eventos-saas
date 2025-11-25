import app from './app';
import dotenv from 'dotenv';
import { initNotificacaoEventoCron } from './cron/notificacaoEventoCron';
dotenv.config();

const PORT = process.env.PORT || 3000;

initNotificacaoEventoCron();

app.get('/', (req, res) => {
  res.status(200).send('OK');
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
