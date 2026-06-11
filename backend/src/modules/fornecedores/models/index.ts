import { Endereco } from '../../enderecos/models/endereco_model.js';
import { User } from '../../users/models/user_model.js';
import { Fornecedor } from './fornecedor_model.js';

export function associateFornecedoresModels(): void {
  Fornecedor.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
  User.hasOne(Fornecedor, { foreignKey: 'user_id', as: 'fornecedor_profile' });

  Fornecedor.belongsTo(Endereco, { foreignKey: 'endereco_id', as: 'endereco' });
  Endereco.hasMany(Fornecedor, { foreignKey: 'endereco_id', as: 'fornecedores' });
}

associateFornecedoresModels();

export { Fornecedor };
