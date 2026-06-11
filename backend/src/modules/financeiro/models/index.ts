import { Cliente } from '../../clientes/models/cliente_model.js';
import { Evento } from '../../eventos/models/evento_model.js';
import { Fornecedor } from '../../fornecedores/models/fornecedor_model.js';
import { Orcamento } from '../../orcamentos/models/orcamento_model.js';
import { Membro } from '../../users/models/membro_model.js';
import { Despesa } from './despesa_model.js';
import { ReceitaParcela } from './receita_parcela_model.js';
import { Receita } from './receita_model.js';

export function associateFinanceiroModels(): void {
  Receita.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
  Evento.hasMany(Receita, { foreignKey: 'evento_id', as: 'receitas' });

  Receita.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });
  Cliente.hasMany(Receita, { foreignKey: 'cliente_id', as: 'receitas' });

  Receita.belongsTo(Orcamento, { foreignKey: 'orcamento_id', as: 'orcamento' });
  Orcamento.hasMany(Receita, { foreignKey: 'orcamento_id', as: 'receitas' });

  Receita.hasMany(ReceitaParcela, { foreignKey: 'receita_id', as: 'parcelas' });
  ReceitaParcela.belongsTo(Receita, { foreignKey: 'receita_id', as: 'receita' });

  Despesa.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
  Evento.hasMany(Despesa, { foreignKey: 'evento_id', as: 'despesas' });

  Despesa.belongsTo(Membro, { foreignKey: 'membro_id', as: 'membro' });
  Membro.hasMany(Despesa, { foreignKey: 'membro_id', as: 'despesas' });

  Despesa.belongsTo(Fornecedor, { foreignKey: 'fornecedor_id', as: 'fornecedor' });
  Fornecedor.hasMany(Despesa, { foreignKey: 'fornecedor_id', as: 'despesas' });
}

associateFinanceiroModels();

export { Despesa, Receita, ReceitaParcela };
