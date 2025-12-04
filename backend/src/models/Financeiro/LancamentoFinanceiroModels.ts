import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { LancamentoFinanceiroInterface, LancamentoFinanceiroCreationInterface } from '../../interfaces/Financeiro/LancamentoFinanceiroInterface';

// Enums
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../enum/LancamentoStatusEnum';

// Models para FKs
import Usuario from '../Usuario/UsuarioModels';
import Evento from '../Evento/EventoModels';
import EventoPromotora from '../Evento/EventoPromotoraModels';
import EventoFornecedor from '../Evento/EventoFornecedorModels';
import Cliente from '../Cliente/ClienteModels';
import Promotora from '../Promotora/PromotoraModels';
import Fornecedor from '../Fornecedor/FornecedorModels';
import CategoriaFinanceira from './CategoriaFinanceiraModels';
import Recorrencia from './RecorrenciaModels'; // <--- Novo Import

class LancamentoFinanceiro extends Model<LancamentoFinanceiroInterface, LancamentoFinanceiroCreationInterface> implements LancamentoFinanceiroInterface {
  public id!: number;
  public codigo_evento!: string | null;
  public tipo!: LancamentoTipoEnum;
  public categoria_entidade!: CategoriaEntidadeEnum;
  public entidade_id!: number | null;
  
  public categoria_financeira_id!: number | null;
  
  // --- Novo Campo para Recorrência ---
  public recorrencia_id!: number | null;

  public descricao!: string;
  public valor!: number;
  public data_vencimento!: Date | null;
  public data_liquidacao!: Date | null;
  public status!: LancamentoStatusEnum;
  public forma_pagamento!: string | null;
  public usuario_lancamento!: number | null;
  public evento_id!: number | null;
  public evento_promotora_id!: number | null;
  public evento_fornecedor_id!: number | null;

  // Declaração de Associações
  declare cliente?: Cliente;
  declare promotora?: Promotora;
  declare fornecedor?: Fornecedor;
  declare evento?: Evento;
  declare categoria_financeira?: CategoriaFinanceira;
  declare recorrencia?: Recorrencia; // <--- Nova Associação
}

LancamentoFinanceiro.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    codigo_evento: { type: new DataTypes.STRING(50), allowNull: true },
    tipo: { type: DataTypes.ENUM(...Object.values(LancamentoTipoEnum)), allowNull: false },
    categoria_entidade: { type: DataTypes.ENUM(...Object.values(CategoriaEntidadeEnum)), allowNull: false },
    entidade_id: { type: DataTypes.INTEGER, allowNull: true },
    
    categoria_financeira_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: CategoriaFinanceira,
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    recorrencia_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Recorrencia,
        key: 'id'
      },
      onUpdate: 'CASCADE',
      // Importante: Se apagar a regra de recorrência, não apagamos o histórico financeiro, apenas desvinculamos.
      onDelete: 'SET NULL' 
    },

    descricao: { type: DataTypes.TEXT, allowNull: false },
    valor: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    data_vencimento: { type: DataTypes.DATE, allowNull: true },
    data_liquidacao: { type: DataTypes.DATE, allowNull: true },
    
    status: { type: DataTypes.ENUM(...Object.values(LancamentoStatusEnum)), allowNull: false, defaultValue: LancamentoStatusEnum.Pendente },
    
    forma_pagamento: { type: new DataTypes.STRING(50), allowNull: true },
    usuario_lancamento: { type: DataTypes.INTEGER, allowNull: true, references: { model: Usuario, key: 'id' } },
    evento_id: { type: DataTypes.INTEGER, allowNull: true, references: { model: Evento, key: 'id' } },
    evento_promotora_id: { type: DataTypes.INTEGER, allowNull: true, references: { model: EventoPromotora, key: 'id' } },
    evento_fornecedor_id: { type: DataTypes.INTEGER, allowNull: true, references: { model: EventoFornecedor, key: 'id' } },
  },
  {
    sequelize,
    tableName: 'lancamento_financeiro',
    timestamps: false,
  }
);

export default LancamentoFinanceiro;