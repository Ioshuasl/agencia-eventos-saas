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
import EventoFornecedor from './EventoFornecedorModels';
import RegistroPonto from './RegistroPontoModels';
import Formulario from './FormularioModels';
import CampoFormulario from './CampoFormularioModels';
import RespostaFormulario from './RespostaFormularioModels';
import LancamentoFinanceiro from './LancamentoFinanceiroModels';
import EventoFoto from './EventoFotoModels';

// ---- DEFINIÇÃO DAS ASSOCIAÇÕES ----

// Relação N-N: Usuario <-> Permissao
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

// Relação 1-1: Cliente <-> Endereco
Cliente.belongsTo(Endereco, {
  foreignKey: 'endereco_id',
  as: 'endereco'
});

Endereco.hasOne(Cliente, {
  foreignKey: 'endereco_id',
  as: 'cliente'
});

// Relação N-1: Fornecedor -> Endereco
Fornecedor.belongsTo(Endereco, {
  foreignKey: 'endereco_id',
  as: 'endereco'
});

Endereco.hasMany(Fornecedor, {
  foreignKey: 'endereco_id',
  as: 'fornecedores'
});

// Relação N-1: Promotora -> Endereco
Promotora.belongsTo(Endereco, { 
  foreignKey: 'endereco_id', 
  as: 'endereco' 
});

Endereco.hasMany(Promotora, { 
  foreignKey: 'endereco_id', 
  as: 'promotoras' 
});

// Relação N-N: Promotora <-> Experiencia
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

// Cada Cliente pode ter muitas avaliações
Cliente.hasMany(Avaliacao, {
  foreignKey: 'entidade_id',
  constraints: false, // Desabilita a restrição de chave estrangeira padrão
  scope: {
    entidade_tipo: 'cliente' // Adiciona um WHERE automático em todas as buscas
  },
  as: 'avaliacoes'
});

// Cada Fornecedor pode ter muitas avaliações
Fornecedor.hasMany(Avaliacao, {
  foreignKey: 'entidade_id',
  constraints: false,
  scope: {
    entidade_tipo: 'fornecedor'
  },
  as: 'avaliacoes'
});

// Cada Promotora pode ter muitas avaliações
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

// Relação N-1: Um Evento pertence a um Cliente
Evento.belongsTo(Cliente, {
  foreignKey: 'cliente_id', // A coluna em 'evento' que faz a ligação
  as: 'cliente'            // O alias que você usa no 'include'
});

// Relação 1-N: Um Cliente pode ter muitos Eventos
Cliente.hasMany(Evento, {
  foreignKey: 'cliente_id',
  as: 'eventos'
});

// Relação N-1: Um Evento é criado por um Usuário
Evento.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario' // Este 'as' deve bater com o do findEventoById
});
// Relação 1-N: Um Usuário pode criar muitos Eventos
Usuario.hasMany(Evento, {
  foreignKey: 'usuario_id',
  as: 'eventos_criados' // 'as' pode ser qualquer nome
});

// Relação 1-N: Um Evento tem muitos Itens.
Evento.hasMany(ItemEvento, {
  foreignKey: 'evento_id',
  as: 'itens'
});

ItemEvento.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});

// Relação N-N: Evento <-> Promotora (usando a tabela de junção rica)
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

// Isso permite buscar os detalhes da relação
Evento.hasMany(EventoPromotora, { foreignKey: 'evento_id', as: 'detalhesPromotoras' });
EventoPromotora.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Promotora.hasMany(EventoPromotora, { foreignKey: 'promotora_id', as: 'participacoes' });
EventoPromotora.belongsTo(Promotora, { foreignKey: 'promotora_id', as: 'promotora' });

// Relação N-N: Evento <-> Fornecedor (usando a tabela de junção rica)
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

// Adicione também as relações diretas com a tabela de junção
Evento.hasMany(EventoFornecedor, { foreignKey: 'evento_id', as: 'detalhesFornecedores' });
EventoFornecedor.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Fornecedor.hasMany(EventoFornecedor, { foreignKey: 'fornecedor_id', as: 'servicosPrestados' });
EventoFornecedor.belongsTo(Fornecedor, { foreignKey: 'fornecedor_id', as: 'fornecedor' });

// Relação 1-N: Um Evento pode ter muitas Fotos
Evento.hasMany(EventoFoto, {
  foreignKey: 'evento_id',
  as: 'fotos'
});
EventoFoto.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});

// Relação N-1: Uma Promotora pode ter enviado muitas Fotos
Promotora.hasMany(EventoFoto, {
  foreignKey: 'promotora_id_upload',
  as: 'fotos_enviadas'
});
EventoFoto.belongsTo(Promotora, {
  foreignKey: 'promotora_id_upload',
  as: 'promotora'
});

// Relação N-1: RegistroPonto -> Promotora
RegistroPonto.belongsTo(Promotora, {
  foreignKey: 'promotora_id',
  as: 'promotora'
});

Promotora.hasMany(RegistroPonto, {
  foreignKey: 'promotora_id',
  as: 'registros_ponto'
});

// Relação N-1: RegistroPonto -> Evento
RegistroPonto.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});

Evento.hasMany(RegistroPonto, {
  foreignKey: 'evento_id',
  as: 'registros_ponto'
});

// Relação N-1: Formulario -> Evento
Formulario.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});

Evento.hasMany(Formulario, {
  foreignKey: 'evento_id',
  as: 'formularios'
});

// Relação N-1: CampoFormulario -> Formulario
CampoFormulario.belongsTo(Formulario, {
  foreignKey: 'formulario_id',
  as: 'formulario'
});

Formulario.hasMany(CampoFormulario, {
  foreignKey: 'formulario_id',
  as: 'campos'
});

// Relação N-1: RespostaFormulario -> CampoFormulario
RespostaFormulario.belongsTo(CampoFormulario, {
  foreignKey: 'campo_id',
  as: 'campo'
});
CampoFormulario.hasMany(RespostaFormulario, {
  foreignKey: 'campo_id',
  as: 'respostas'
});

// Relação N-1: RespostaFormulario -> Promotora
RespostaFormulario.belongsTo(Promotora, {
  foreignKey: 'promotora_id',
  as: 'promotora'
});
Promotora.hasMany(RespostaFormulario, {
  foreignKey: 'promotora_id',
  as: 'respostas'
});

// Relação N-1: RespostaFormulario -> Evento
RespostaFormulario.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});
Evento.hasMany(RespostaFormulario, {
  foreignKey: 'evento_id',
  as: 'respostas_formulario'
});

// Relações N-1 padrão
LancamentoFinanceiro.belongsTo(Usuario, { foreignKey: 'usuario_lancamento', as: 'usuario' });
Usuario.hasMany(LancamentoFinanceiro, { foreignKey: 'usuario_lancamento', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
Evento.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_id', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(EventoPromotora, { foreignKey: 'evento_promotora_id', as: 'detalhe_promotora' });
EventoPromotora.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_promotora_id', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(EventoFornecedor, { foreignKey: 'evento_fornecedor_id', as: 'detalhe_fornecedor' });
EventoFornecedor.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_fornecedor_id', as: 'lancamentos' });

// Relações Polimórficas (Entidade: Cliente, Promotora, Fornecedor)
Cliente.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'cliente' }, as: 'lancamentos' });
Promotora.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'promotora' }, as: 'lancamentos' });
Fornecedor.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'fornecedor' }, as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(Cliente, { foreignKey: 'entidade_id', constraints: false, as: 'cliente' });
LancamentoFinanceiro.belongsTo(Promotora, { foreignKey: 'entidade_id', constraints: false, as: 'promotora' });
LancamentoFinanceiro.belongsTo(Fornecedor, { foreignKey: 'entidade_id', constraints: false, as: 'fornecedor' });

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
  EventoFornecedor,
  RegistroPonto,
  Formulario,
  CampoFormulario,
  RespostaFormulario,
  LancamentoFinanceiro,
  EventoFoto
};