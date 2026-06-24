import 'dotenv/config';
import sequelize from './shared/config/database.js';
import {
  assertDatabaseAvailable,
  isConnectionRefusedError,
  printDatabaseStartupHelp,
} from './shared/database/check_database_preflight.js';
import { registerAllModels } from './shared/database/register_models.js';
import { empresaConfigService } from './modules/configuracoes/services/empresa_config_service.js';
import { runSeeders } from './shared/database/seeders/index.js';
import app from './app.js';
import { registerNotificacoesCronJobs } from './modules/notificacoes/cron/notificacoes_cron.js';

const PORT = Number(process.env.PORT ?? 3000);

async function bootstrap(): Promise<void> {
  registerAllModels();

  await assertDatabaseAvailable();

  try {
    await sequelize.authenticate();
  } catch (error) {
    if (isConnectionRefusedError(error)) {
      await printDatabaseStartupHelp({ sequelizeError: error });
    } else {
      console.error('Falha ao autenticar no PostgreSQL:', error);
      console.error('Verifique usuário, senha e nome do banco em backend/.env');
    }
    process.exit(1);
  }

  await sequelize.sync();
  await empresaConfigService.ensureDefault();
  await runSeeders();

  app.listen(PORT, () => {
    console.log(`Oppus API rodando na porta ${PORT}`);
    registerNotificacoesCronJobs();
  });
}

bootstrap().catch(async (err: unknown) => {
  if (isConnectionRefusedError(err)) {
    await printDatabaseStartupHelp({ sequelizeError: err });
  } else {
    console.error('Falha ao iniciar a API:', err);
  }
  process.exit(1);
});
