import { Endereco } from '../../enderecos/models/endereco_model.js';
import { User } from '../../users/models/user_model.js';
import { ClientePjRepresentante } from './cliente_representante_model.js';
import { Cliente } from './cliente_model.js';
import { ClientePf } from './cliente_pf_model.js';
import { ClientePj } from './cliente_pj_model.js';

export function associateClientesModels(): void {
  Cliente.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
  User.hasOne(Cliente, { foreignKey: 'user_id', as: 'cliente_profile' });

  Cliente.belongsTo(Endereco, { foreignKey: 'endereco_id', as: 'endereco' });
  Endereco.hasMany(Cliente, { foreignKey: 'endereco_id', as: 'clientes' });

  Cliente.hasOne(ClientePf, { foreignKey: 'cliente_id', as: 'pf' });
  ClientePf.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });

  Cliente.hasOne(ClientePj, { foreignKey: 'cliente_id', as: 'pj' });
  ClientePj.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });

  Cliente.hasMany(ClientePjRepresentante, { foreignKey: 'cliente_id', as: 'representantes' });
  ClientePjRepresentante.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });
  ClientePjRepresentante.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
  User.hasOne(ClientePjRepresentante, { foreignKey: 'user_id', as: 'representante_profile' });
}

associateClientesModels();

export { Cliente, ClientePf, ClientePj, ClientePjRepresentante };

export type { ClienteCreationAttributes } from './cliente_model.js';
