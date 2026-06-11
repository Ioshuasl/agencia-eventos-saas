import { Cliente } from '../../clientes/models/cliente_model.js';
import { OrcamentoItem } from './orcamento_item_model.js';
import { Orcamento } from './orcamento_model.js';

export function associateOrcamentosModels(): void {
  Orcamento.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });
  Cliente.hasMany(Orcamento, { foreignKey: 'cliente_id', as: 'orcamentos' });

  Orcamento.hasMany(OrcamentoItem, { foreignKey: 'orcamento_id', as: 'itens' });
  OrcamentoItem.belongsTo(Orcamento, { foreignKey: 'orcamento_id', as: 'orcamento' });

  Orcamento.belongsTo(Orcamento, { foreignKey: 'orcamento_raiz_id', as: 'raiz' });
  Orcamento.hasMany(Orcamento, { foreignKey: 'orcamento_raiz_id', as: 'versoes' });
}

associateOrcamentosModels();

export { Orcamento, OrcamentoItem };
