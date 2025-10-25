import app from './app';
import dotenv from 'dotenv';
dotenv.config();

const PORT = Number(process.env.PORT);

app.get('/', (req, res) => {
  res.status(200).send('OK');
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
