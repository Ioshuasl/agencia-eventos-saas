import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { EventoInterface, EventoCreationInterface } from '../../interfaces/Evento/EventoInterface';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import Cliente from '../Cliente/ClienteModels';
import Usuario from '../Usuario/UsuarioModels';
import TipoEvento from './TipoEventoModels';
import ItemEvento from './ItemEventoModels';
import EventoPromotora from './EventoPromotoraModels';
import EventoFornecedor from './EventoFornecedorModels';

class Evento extends Model<EventoInterface, EventoCreationInterface> implements EventoInterface {
  public id!: number;
  public codigo!: string;
  public status!: EventoStatusEnum;
  public cliente_id!: number;
  public usuario_id!: number;
  public data!: Date;
  public data_inicio!: string;
  public data_fim!: string | null;
  public tipo_evento_id!: number;
  public valor!: number;
  public previsao_recebimento!: Date | null;
  public lucro!: number | null;
  
  // Novos campos declarados na classe
  public manter_valor_manual!: boolean;
  public link_localizacao!: string | null;

  public local_evento!: string | null;
  public cidade_evento!: string | null;
  public uf_evento!: string | null;

  declare cliente?: Cliente;
  declare usuario?: Usuario;
  declare tipo_evento?: TipoEvento;
  declare itens?: ItemEvento[];
  declare detalhesPromotoras?: EventoPromotora[];
  declare detalhesFornecedores?: EventoFornecedor[];
}

Evento.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    codigo: {
      type: new DataTypes.STRING(50),
      unique: true,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(EventoStatusEnum)),
      allowNull: false,
      defaultValue: EventoStatusEnum.Orcamento,
    },
    cliente_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: Cliente, key: 'id' },
    },
    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: Usuario, key: 'id' },
    },
    data: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    data_inicio: {
      type: DataTypes.DATEONLY, // Alterado para apenas data
      allowNull: false,
    },
    data_fim: {
      type: DataTypes.DATEONLY, // Alterado para apenas data
      allowNull: true,
    },
    tipo_evento_id: { 
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: TipoEvento, key: 'id' },
      defaultValue: 1
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    // --- Campo de Controle Financeiro ---
    manter_valor_manual: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    previsao_recebimento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lucro: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    link_localizacao: {
      type: DataTypes.STRING(500), // 500 chars para links longos
      allowNull: true,
    },
    local_evento: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    cidade_evento: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    uf_evento: {
      type: DataTypes.STRING(2),
      allowNull: true,
    }
  },
  {
    sequelize,
    tableName: 'evento',
    timestamps: false,
  }
);

export default Evento;