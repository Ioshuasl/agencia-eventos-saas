import { seedEnderecos } from './seed_enderecos.js';
import { seedFormulariosPadrao } from './seed_formularios_padrao.js';
import { seedUsersAcl } from './seed_users_acl.js';

/** Executa seeds de desenvolvimento após `sequelize.sync()`. */
export async function runSeeders(): Promise<void> {
  await seedUsersAcl();
  await seedEnderecos();
  await seedFormulariosPadrao();
}

export { seedUsersAcl } from './seed_users_acl.js';
export { seedEnderecos } from './seed_enderecos.js';
export { seedFormulariosPadrao } from './seed_formularios_padrao.js';
