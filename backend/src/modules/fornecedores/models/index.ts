import { Endereco } from '../../enderecos/models/endereco_model.js';
import { Evento } from '../../eventos/models/evento_model.js';
import { User } from '../../users/models/user_model.js';
import { FornecedorAvaliacao } from './fornecedor_avaliacao_model.js';
import { FornecedorContato } from './fornecedor_contato_model.js';
import { Fornecedor } from './fornecedor_model.js';

export function associateFornecedoresModels(): void {
  Fornecedor.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
  User.hasOne(Fornecedor, { foreignKey: 'user_id', as: 'fornecedor_profile' });

  Fornecedor.belongsTo(Endereco, { foreignKey: 'endereco_id', as: 'endereco' });
  Endereco.hasMany(Fornecedor, { foreignKey: 'endereco_id', as: 'fornecedores' });

  Fornecedor.hasMany(FornecedorContato, { foreignKey: 'fornecedor_id', as: 'contatos' });
  FornecedorContato.belongsTo(Fornecedor, { foreignKey: 'fornecedor_id', as: 'fornecedor' });

  Fornecedor.hasMany(FornecedorAvaliacao, { foreignKey: 'fornecedor_id', as: 'avaliacoes' });
  FornecedorAvaliacao.belongsTo(Fornecedor, { foreignKey: 'fornecedor_id', as: 'fornecedor' });
  FornecedorAvaliacao.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
  FornecedorAvaliacao.belongsTo(User, { foreignKey: 'avaliado_por', as: 'avaliador' });
}

associateFornecedoresModels();

export { Fornecedor, FornecedorContato, FornecedorAvaliacao };
