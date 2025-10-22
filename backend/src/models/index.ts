// index.ts (REFATORADO)

import Usuario from './UsuarioModels';
import Permissao from './PermissaoModels';
import UsuarioPermissao from './UsuarioPermissaoModels';
import Endereco from './EnderecoModels';
import Cliente from './ClienteModels';
import Fornecedor from './FornecedorModels';
import Promotora from './PromotoraModels';
import Experiencia from './ExperienciaModels';
import PromotoraExperiencia from './PromotoraExperienciaModels';
import Avaliacao from './AvaliacaoModels';
import Evento from './EventoModels';
import ItemEvento from './ItemEventoModels';
import EventoPromotora from './EventoPromotoraModels';
import DiaTrabalhoPromotora from './DiaTrabalhoPromotoraModels'; // <-- ADICIONADO
import EventoFornecedor from './EventoFornecedorModels';
import RegistroPonto from './RegistroPontoModels';
import Formulario from './FormularioModels';
import CampoFormulario from './CampoFormularioModels';
import RespostaFormulario from './RespostaFormularioModels';
import LancamentoFinanceiro from './LancamentoFinanceiroModels';
import EventoFoto from './EventoFotoModels';

// ---- DEFINIÇÃO DAS ASSOCIAÇÕES ----

// Relação N-N: Usuario <-> Permissao (Sem Alteração)
Usuario.belongsToMany(Permissao, {
  through: UsuarioPermissao,
  foreignKey: 'usuario_id',
  otherKey: 'permissao_id',
  as: 'permissoes',
});

Permissao.belongsToMany(Usuario, {
  through: UsuarioPermissao,
  foreignKey: 'permissao_id',
  otherKey: 'usuario_id',
  as: 'usuarios',
});

// Relação 1-1: Cliente <-> Endereco (Sem Alteração)
Cliente.belongsTo(Endereco, {
  foreignKey: 'endereco_id',
  as: 'endereco'
});

Endereco.hasOne(Cliente, {
  foreignKey: 'endereco_id',
  as: 'cliente'
});

// Relação N-1: Fornecedor -> Endereco (Sem Alteração)
Fornecedor.belongsTo(Endereco, {
  foreignKey: 'endereco_id',
  as: 'endereco'
});

Endereco.hasMany(Fornecedor, {
  foreignKey: 'endereco_id',
  as: 'fornecedores'
});

// Relação N-1: Promotora -> Endereco (Sem Alteração)
Promotora.belongsTo(Endereco, { 
  foreignKey: 'endereco_id', 
  as: 'endereco' 
});

Endereco.hasMany(Promotora, { 
  foreignKey: 'endereco_id', 
  as: 'promotoras' 
});

// Relação N-N: Promotora <-> Experiencia (Sem Alteração)
Promotora.belongsToMany(Experiencia, {
  through: PromotoraExperiencia,
  foreignKey: 'promotora_id',
  otherKey: 'experiencia_id',
  as: 'experiencias',
});

Experiencia.belongsToMany(Promotora, {
  through: PromotoraExperiencia,
  foreignKey: 'experiencia_id',
  otherKey: 'promotora_id',
  as: 'promotoras',
});

// Relações Polimórficas de Avaliacao (Sem Alteração)
Cliente.hasMany(Avaliacao, {
  foreignKey: 'entidade_id',
  constraints: false, 
  scope: {
    entidade_tipo: 'cliente'
  },
  as: 'avaliacoes'
});

Fornecedor.hasMany(Avaliacao, {
  foreignKey: 'entidade_id',
  constraints: false,
  scope: {
    entidade_tipo: 'fornecedor'
  },
  as: 'avaliacoes'
});

Promotora.hasMany(Avaliacao, {
  foreignKey: 'entidade_id',
  constraints: false,
  scope: {
    entidade_tipo: 'promotora'
  },
  as: 'avaliacoes'
});

Avaliacao.belongsTo(Cliente, { foreignKey: 'entidade_id', constraints: false, as: 'cliente' });
Avaliacao.belongsTo(Fornecedor, { foreignKey: 'entidade_id', constraints: false, as: 'fornecedor' });
Avaliacao.belongsTo(Promotora, { foreignKey: 'entidade_id', constraints: false, as: 'promotora' });

// Relações Evento <-> Cliente e Evento <-> Usuario (Sem Alteração)
Evento.belongsTo(Cliente, {
  foreignKey: 'cliente_id', 
  as: 'cliente'            
});

Cliente.hasMany(Evento, {
  foreignKey: 'cliente_id',
  as: 'eventos'
});

Evento.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});

Usuario.hasMany(Evento, {
  foreignKey: 'usuario_id',
  as: 'eventos_criados'
});

// Relação 1-N: Evento -> ItemEvento (Sem Alteração)
Evento.hasMany(ItemEvento, {
  foreignKey: 'evento_id',
  as: 'itens'
});

ItemEvento.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});


// ---- SEÇÃO REFATORADA: Evento <-> Promotora <-> DiaTrabalho ----

// Relação N-N: Evento <-> Promotora (usando EventoPromotora) (Sem Alteração)
// Isso define a 'alocação' geral
Evento.belongsToMany(Promotora, {
  through: EventoPromotora,
  foreignKey: 'evento_id',
  otherKey: 'promotora_id',
  as: 'promotoras'
});

Promotora.belongsToMany(Evento, {
  through: EventoPromotora,
  foreignKey: 'promotora_id',
  otherKey: 'evento_id',
  as: 'eventos'
});

// Relações diretas com a tabela de junção (Alocação) (Sem Alteração)
Evento.hasMany(EventoPromotora, { foreignKey: 'evento_id', as: 'detalhesPromotoras' });
EventoPromotora.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Promotora.hasMany(EventoPromotora, { foreignKey: 'promotora_id', as: 'participacoes' });
EventoPromotora.belongsTo(Promotora, { foreignKey: 'promotora_id', as: 'promotora' });

// ADICIONADO: Relação 1-N: Alocação (EventoPromotora) -> Diárias (DiaTrabalhoPromotora)
// Cada alocação pode ter múltiplas diárias de trabalho.
EventoPromotora.hasMany(DiaTrabalhoPromotora, {
  foreignKey: 'evento_promotora_id',
  as: 'diarias'
});

DiaTrabalhoPromotora.belongsTo(EventoPromotora, {
  foreignKey: 'evento_promotora_id',
  as: 'alocacao' // 'alocacao' ou 'evento_promotora'
});

// -----------------------------------------------------------------


// Relação N-N: Evento <-> Fornecedor (Sem Alteração)
Evento.belongsToMany(Fornecedor, {
  through: EventoFornecedor,
  foreignKey: 'evento_id',
  otherKey: 'fornecedor_id',
  as: 'fornecedores'
});

Fornecedor.belongsToMany(Evento, {
  through: EventoFornecedor,
  foreignKey: 'fornecedor_id',
  otherKey: 'evento_id',
  as: 'eventos'
});

Evento.hasMany(EventoFornecedor, { foreignKey: 'evento_id', as: 'detalhesFornecedores' });
EventoFornecedor.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Fornecedor.hasMany(EventoFornecedor, { foreignKey: 'fornecedor_id', as: 'servicosPrestados' });
EventoFornecedor.belongsTo(Fornecedor, { foreignKey: 'fornecedor_id', as: 'fornecedor' });

// Relação Evento -> Fotos -> Promotora (Upload) (Sem Alteração)
Evento.hasMany(EventoFoto, {
  foreignKey: 'evento_id',
  as: 'fotos'
});
EventoFoto.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});

Promotora.hasMany(EventoFoto, {
  foreignKey: 'promotora_id_upload',
  as: 'fotos_enviadas'
});
EventoFoto.belongsTo(Promotora, {
  foreignKey: 'promotora_id_upload',
  as: 'promotora'
});

// Relação RegistroPonto -> Promotora / Evento (Sem Alteração)
// (Este model permanece como um log de auditoria)
RegistroPonto.belongsTo(Promotora, {
  foreignKey: 'promotora_id',
  as: 'promotora'
});
Promotora.hasMany(RegistroPonto, {
  foreignKey: 'promotora_id',
  as: 'registros_ponto'
});

RegistroPonto.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});
Evento.hasMany(RegistroPonto, {
  foreignKey: 'evento_id',
  as: 'registros_ponto'
});

// Relação Evento -> Formulario -> CampoFormulario (Sem Alteração)
Formulario.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});
Evento.hasMany(Formulario, {
  foreignKey: 'evento_id',
  as: 'formularios'
});

CampoFormulario.belongsTo(Formulario, {
  foreignKey: 'formulario_id',
  as: 'formulario'
});
Formulario.hasMany(CampoFormulario, {
  foreignKey: 'formulario_id',
  as: 'campos'
});


// ---- SEÇÃO REFATORADA: RespostaFormulario ----

// Relação N-1: RespostaFormulario -> CampoFormulario (Sem Alteração)
RespostaFormulario.belongsTo(CampoFormulario, {
  foreignKey: 'campo_id',
  as: 'campo'
});
CampoFormulario.hasMany(RespostaFormulario, {
  foreignKey: 'campo_id',
  as: 'respostas'
});

// REMOVIDO: Relação N-1: RespostaFormulario -> Promotora
// REMOVIDO: Promotora.hasMany(RespostaFormulario, ...)

// REMOVIDO: Relação N-1: RespostaFormulario -> Evento
// REMOVIDO: Evento.hasMany(RespostaFormulario, ...)

// ADICIONADO: Relação N-1: RespostaFormulario -> DiaTrabalhoPromotora
// A resposta agora pertence a uma diária específica.
RespostaFormulario.belongsTo(DiaTrabalhoPromotora, {
  foreignKey: 'dia_trabalho_id',
  as: 'dia_trabalho'
});

// ADICIONADO: Relação 1-N: DiaTrabalhoPromotora -> RespostaFormulario
DiaTrabalhoPromotora.hasMany(RespostaFormulario, {
  foreignKey: 'dia_trabalho_id',
  as: 'respostas_formulario' // Cada diária tem um conjunto de respostas
});

// -----------------------------------------------------------------


// Relações de LancamentoFinanceiro (Sem Alteração)
// (A lógica de associar o lançamento a EventoPromotora ainda está correta,
// pois o pagamento é feito contra a alocação/contrato geral)
LancamentoFinanceiro.belongsTo(Usuario, { foreignKey: 'usuario_lancamento', as: 'usuario' });
Usuario.hasMany(LancamentoFinanceiro, { foreignKey: 'usuario_lancamento', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
Evento.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_id', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(EventoPromotora, { foreignKey: 'evento_promotora_id', as: 'detalhe_promotora' });
EventoPromotora.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_promotora_id', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(EventoFornecedor, { foreignKey: 'evento_fornecedor_id', as: 'detalhe_fornecedor' });
EventoFornecedor.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_fornecedor_id', as: 'lancamentos' });

// Relações Polimórficas de LancamentoFinanceiro (Sem Alteração)
Cliente.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'cliente' }, as: 'lancamentos' });
Promotora.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'promotora' }, as: 'lancamentos' });
Fornecedor.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'fornecedor' }, as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(Cliente, { foreignKey: 'entidade_id', constraints: false, as: 'cliente' });
LancamentoFinanceiro.belongsTo(Promotora, { foreignKey: 'entidade_id', constraints: false, as: 'promotora' });
LancamentoFinanceiro.belongsTo(Fornecedor, { foreignKey: 'entidade_id', constraints: false, as: 'fornecedor' });

// Exportações
export {
  Usuario,
  Permissao,
  UsuarioPermissao,
  Endereco,
  Cliente,
  Fornecedor,
  Promotora,
  Experiencia,
  PromotoraExperiencia,
  Avaliacao,
  Evento,
  ItemEvento,
  EventoPromotora,
  DiaTrabalhoPromotora, // <-- ADICIONADO
  EventoFornecedor,
  RegistroPonto,
  Formulario,
  CampoFormulario,
  RespostaFormulario,
  LancamentoFinanceiro,
  EventoFoto
};