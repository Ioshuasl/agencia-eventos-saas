import 'dotenv/config';
import sequelize from './shared/config/database.js';
import { registerAllModels } from './shared/database/register_models.js';
import app from './app.js';

const PORT = Number(process.env.PORT ?? 3000);

async function bootstrap(): Promise<void> {
  registerAllModels();

  await sequelize.authenticate();
  await sequelize.sync();

  app.listen(PORT, () => {
    console.log(`Oppus API rodando na porta ${PORT}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error('Falha ao iniciar a API:', err);
  process.exit(1);
});
