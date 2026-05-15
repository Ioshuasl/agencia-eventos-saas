import 'dotenv/config';
import './modules/users/models/index.js';
import app from './app.js';

const PORT = Number(process.env.PORT ?? 3000);

app.listen(PORT, () => {
  console.log(`Oppus API rodando na porta ${PORT}`);
});
