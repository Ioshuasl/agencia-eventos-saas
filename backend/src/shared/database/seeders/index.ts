import { seedEnderecos } from './seed_enderecos.js';
import { seedUsersAcl } from './seed_users_acl.js';

/** Executa seeds de desenvolvimento após `sequelize.sync()`. */
export async function runSeeders(): Promise<void> {
  await seedUsersAcl();
  await seedEnderecos();
}

export { seedUsersAcl } from './seed_users_acl.js';
export { seedEnderecos } from './seed_enderecos.js';
