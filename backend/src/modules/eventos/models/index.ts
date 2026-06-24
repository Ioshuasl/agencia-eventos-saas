import { Membro } from '../../users/models/membro_model.js';
import { User } from '../../users/models/user_model.js';
import { Funcao } from '../../equipe/models/funcao_model.js';



import { Orcamento } from '../../orcamentos/models/orcamento_model.js';



import { CentroCusto } from './centro_custo_model.js';



import { EventoBudgetItem } from './evento_budget_item_model.js';



import { EventoCronogramaEtapa } from './evento_cronograma_etapa_model.js';
import { EventoMembro } from './evento_membro_model.js';
import { EventoFornecedor } from './evento_fornecedor_model.js';
import { Fornecedor } from '../../fornecedores/models/fornecedor_model.js';



import { EventoStatusLog } from './evento_status_log_model.js';



import { Evento } from './evento_model.js';







export function associateEventosModels(): void {



  Evento.belongsTo(Orcamento, { foreignKey: 'orcamento_id', as: 'orcamento' });



  Orcamento.hasOne(Evento, { foreignKey: 'orcamento_id', as: 'evento' });







  Evento.belongsTo(CentroCusto, { foreignKey: 'centro_custo_id', as: 'centro_custo' });



  CentroCusto.hasMany(Evento, { foreignKey: 'centro_custo_id', as: 'eventos' });







  Evento.hasMany(EventoStatusLog, { foreignKey: 'evento_id', as: 'status_logs' });



  EventoStatusLog.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });







  Evento.hasMany(EventoCronogramaEtapa, { foreignKey: 'evento_id', as: 'cronograma_etapas' });



  EventoCronogramaEtapa.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });







  Evento.hasMany(EventoBudgetItem, { foreignKey: 'evento_id', as: 'budget_itens' });



  EventoBudgetItem.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });



  EventoBudgetItem.belongsTo(CentroCusto, { foreignKey: 'centro_custo_id', as: 'centro_custo' });



  CentroCusto.hasMany(EventoBudgetItem, { foreignKey: 'centro_custo_id', as: 'budget_itens' });







  EventoCronogramaEtapa.belongsTo(User, {



    foreignKey: 'responsavel_user_id',



    as: 'responsavel',



  });







  Evento.hasMany(EventoMembro, { foreignKey: 'evento_id', as: 'membros' });



  EventoMembro.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });



  EventoMembro.belongsTo(Membro, { foreignKey: 'membro_id', as: 'membro' });



  EventoMembro.belongsTo(Funcao, { foreignKey: 'funcao_id', as: 'funcao' });



  Evento.hasMany(EventoFornecedor, { foreignKey: 'evento_id', as: 'fornecedores' });



  EventoFornecedor.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });



  EventoFornecedor.belongsTo(Fornecedor, { foreignKey: 'fornecedor_id', as: 'fornecedor' });



}







associateEventosModels();







export { Evento, EventoStatusLog, EventoCronogramaEtapa, EventoMembro, EventoFornecedor, CentroCusto, EventoBudgetItem };




