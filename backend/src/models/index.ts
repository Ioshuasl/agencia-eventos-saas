import Usuario from './Usuario/UsuarioModels';
import Permissao from './Usuario/PermissaoModels';
import UsuarioPermissao from './Usuario/UsuarioPermissaoModels';
import Endereco from './Endereco/EnderecoModels';
import Cliente from './Cliente/ClienteModels';
import Fornecedor from './Fornecedor/FornecedorModels';
import Promotora from './Promotora/PromotoraModels';
import Experiencia from './Promotora/ExperienciaModels';
import PromotoraExperiencia from './Promotora/PromotoraExperienciaModels';
import Avaliacao from './Avaliacao/AvaliacaoModels';
import Evento from './Evento/EventoModels';
import ItemEvento from './Evento/ItemEventoModels';
import EventoPromotora from './Evento/EventoPromotoraModels';
import DiaTrabalhoPromotora from './Evento/DiaTrabalhoPromotoraModels';
import AjusteDiaria from './Evento/AjusteDiariaModels';
import EventoFornecedor from './Evento/EventoFornecedorModels';
import RegistroPonto from './Evento/RegistroPontoModels';
import Formulario from './Formulario/FormularioModels';
import CampoFormulario from './Formulario/CampoFormularioModels';
import RespostaFormulario from './Formulario/RespostaFormularioModels';
import LancamentoFinanceiro from './Financeiro/LancamentoFinanceiroModels';
import EventoFoto from './Evento/EventoFotoModels';
import ProdutoFornecedor from './Fornecedor/ProdutoFornecedorModels';
import CategoriaFornecedor from './Fornecedor/CategoriaFornecedorModels';
import TipoEvento from './Evento/TipoEventoModels';
import ItemEntregaFornecedor from './Evento/ItemEntregaFornecedorModels';
import Sequencia from './Sequencia/SequenciaModels';
import CategoriaFinanceira from './Financeiro/CategoriaFinanceiraModels';
import Recorrencia from './Financeiro/RecorrenciaModels';
import PromotoraFoto from './Promotora/PromotoraFotoModels';
import PerfilPromotora from './Promotora/PerfilPromotoraModels';
import PromotoraPerfil from './Promotora/PromotoraPerfilModels';
import Uniforme from './Evento/UniformeModels';
import NotaFiscal from './Financeiro/NotaFiscalModels';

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

// Relação 1-N: Fornecedor -> Produto
Fornecedor.hasMany(ProdutoFornecedor, {
  foreignKey: 'fornecedor_id',
  as: 'produtos' // Um fornecedor poderá ser consultado com seus 'produtos'
});

ProdutoFornecedor.belongsTo(Fornecedor, {
  foreignKey: 'fornecedor_id',
  as: 'fornecedor' // Um produto poderá ser consultado com seu 'fornecedor'
});

// Relação 1-N: CategoriaFornecedor -> Fornecedor
CategoriaFornecedor.hasMany(Fornecedor, {
  foreignKey: 'categoriaFornecedor_id',
  as: 'fornecedores' // Uma categoria pode ter vários fornecedores
});

Fornecedor.belongsTo(CategoriaFornecedor, {
  foreignKey: 'categoriaFornecedor_id',
  as: 'categoria' // Um fornecedor pertence a uma categoria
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

// Relações Polimórficas de Avaliacao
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

// Relações Evento <-> Cliente e Evento <-> Usuario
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

// Relação 1-N: Evento -> ItemEvento
Evento.hasMany(ItemEvento, {
  foreignKey: 'evento_id',
  as: 'itens'
});

ItemEvento.belongsTo(Evento, {
  foreignKey: 'evento_id',
  as: 'evento'
});

// Relação N-N: Evento <-> Promotora (usando EventoPromotora)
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

// Relações diretas com a tabela de junção (Alocação)
Evento.hasMany(EventoPromotora, { foreignKey: 'evento_id', as: 'detalhesPromotoras' });
EventoPromotora.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });

Promotora.hasMany(EventoPromotora, { foreignKey: 'promotora_id', as: 'participacoes' });
EventoPromotora.belongsTo(Promotora, { foreignKey: 'promotora_id', as: 'promotora' });

// Relação 1-N: Alocação (EventoPromotora) -> Diárias (DiaTrabalhoPromotora)
EventoPromotora.hasMany(DiaTrabalhoPromotora, {
  foreignKey: 'evento_promotora_id',
  as: 'diarias'
});

DiaTrabalhoPromotora.belongsTo(EventoPromotora, {
  foreignKey: 'evento_promotora_id',
  as: 'alocacao'
});

// Cada diária pode ter múltiplos lançamentos de gastos ou descontos.
DiaTrabalhoPromotora.hasMany(AjusteDiaria, {
  foreignKey: 'dia_trabalho_id',
  as: 'ajustes' // ex: diarias.ajustes (incluirá gastos e descontos)
});

AjusteDiaria.belongsTo(DiaTrabalhoPromotora, {
  foreignKey: 'dia_trabalho_id',
  as: 'dia_trabalho'
});

// Relação N-N: Evento <-> Fornecedor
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

EventoFornecedor.hasMany(ItemEntregaFornecedor, {
  as: 'itens_entrega',
  foreignKey: 'evento_fornecedor_id',
});

// Relação Evento -> Fotos -> Promotora (Upload)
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

// Relação RegistroPonto -> Promotora / Evento (Log de Auditoria)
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


// Um tipo de evento pode ter vários eventos, mas um evento só tem um tipo.
TipoEvento.hasMany(Evento, {
  foreignKey: 'tipo_evento_id',
  as: 'eventos'
});
Evento.belongsTo(TipoEvento, {
  foreignKey: 'tipo_evento_id',
  as: 'tipo_evento'
});

// Um tipo de evento pode ter vários formulários padrão.
TipoEvento.hasMany(Formulario, {
  foreignKey: 'tipo_evento_id',
  as: 'formularios'
});
Formulario.belongsTo(TipoEvento, {
  foreignKey: 'tipo_evento_id',
  as: 'tipo_evento'
});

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

// Relação N-1: RespostaFormulario -> DiaTrabalhoPromotora
RespostaFormulario.belongsTo(DiaTrabalhoPromotora, {
  foreignKey: 'dia_trabalho_id',
  as: 'dia_trabalho'
});
// Relação 1-N: DiaTrabalhoPromotora -> RespostaFormulario
DiaTrabalhoPromotora.hasMany(RespostaFormulario, {
  foreignKey: 'dia_trabalho_id',
  as: 'respostas_formulario'
});

// Relações de LancamentoFinanceiro
LancamentoFinanceiro.belongsTo(Usuario, { foreignKey: 'usuario_lancamento', as: 'usuario' });
Usuario.hasMany(LancamentoFinanceiro, { foreignKey: 'usuario_lancamento', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
Evento.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_id', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(EventoPromotora, { foreignKey: 'evento_promotora_id', as: 'detalhe_promotora' });
EventoPromotora.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_promotora_id', as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(EventoFornecedor, { foreignKey: 'evento_fornecedor_id', as: 'detalhe_fornecedor' });
EventoFornecedor.hasMany(LancamentoFinanceiro, { foreignKey: 'evento_fornecedor_id', as: 'lancamentos' });

// Relações Polimórficas de LancamentoFinanceiro
Cliente.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'cliente' }, as: 'lancamentos' });
Promotora.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'promotora' }, as: 'lancamentos' });
Fornecedor.hasMany(LancamentoFinanceiro, { foreignKey: 'entidade_id', constraints: false, scope: { categoria_entidade: 'fornecedor' }, as: 'lancamentos' });

LancamentoFinanceiro.belongsTo(Cliente, { foreignKey: 'entidade_id', constraints: false, as: 'cliente' });
LancamentoFinanceiro.belongsTo(Promotora, { foreignKey: 'entidade_id', constraints: false, as: 'promotora' });
LancamentoFinanceiro.belongsTo(Fornecedor, { foreignKey: 'entidade_id', constraints: false, as: 'fornecedor' });

LancamentoFinanceiro.belongsTo(CategoriaFinanceira, {
  foreignKey: 'categoria_financeira_id',
  as: 'categoria_financeira'
});

CategoriaFinanceira.hasMany(LancamentoFinanceiro, {
  foreignKey: 'categoria_financeira_id',
  as: 'lancamentos'
});

// Relação 1-N: Uma Recorrência tem vários Lançamentos Financeiros
Recorrencia.hasMany(LancamentoFinanceiro, {
  foreignKey: 'recorrencia_id',
  as: 'lancamentos' // Permite usar include: [{ model: LancamentoFinanceiro, as: 'lancamentos' }]
});

// Relação N-1: Um Lançamento Financeiro pertence a uma Recorrência
LancamentoFinanceiro.belongsTo(Recorrencia, {
  foreignKey: 'recorrencia_id',
  as: 'recorrencia' // Permite usar include: [{ model: Recorrencia, as: 'recorrencia' }]
});

Promotora.hasMany(PromotoraFoto, {
  foreignKey: 'promotora_id',
  as: 'fotos_galeria' // Alias para buscar no include
});

PromotoraFoto.belongsTo(Promotora, {
  foreignKey: 'promotora_id',
  as: 'promotora'
});

Promotora.belongsToMany(PerfilPromotora, {
  through: PromotoraPerfil,
  foreignKey: 'promotora_id',
  otherKey: 'perfil_id',
  as: 'perfis',
});

PerfilPromotora.belongsToMany(Promotora, {
  through: PromotoraPerfil,
  foreignKey: 'perfil_id',
  otherKey: 'promotora_id',
  as: 'promotoras',
});

// Relações de Uniforme
Uniforme.hasMany(ItemEvento, { foreignKey: 'uniforme_id', as: 'itens_evento' });
ItemEvento.belongsTo(Uniforme, { foreignKey: 'uniforme_id', as: 'uniforme' });

Uniforme.hasMany(EventoPromotora, { foreignKey: 'uniforme_id', as: 'alocacoes' });
EventoPromotora.belongsTo(Uniforme, { foreignKey: 'uniforme_id', as: 'uniforme' });

// Relações de Nota Fiscal
NotaFiscal.belongsTo(Evento, { foreignKey: 'evento_id', as: 'evento' });
Evento.hasMany(NotaFiscal, { foreignKey: 'evento_id', as: 'notas_fiscais' });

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
  DiaTrabalhoPromotora,
  AjusteDiaria,
  EventoFornecedor,
  RegistroPonto,
  Formulario,
  CampoFormulario,
  RespostaFormulario,
  LancamentoFinanceiro,
  EventoFoto,
  ProdutoFornecedor,
  CategoriaFornecedor,
  TipoEvento,
  ItemEntregaFornecedor,
  Sequencia,
  CategoriaFinanceira,
  Recorrencia,
  PromotoraFoto,
  PerfilPromotora,
  PromotoraPerfil,
  Uniforme,
  NotaFiscal
};