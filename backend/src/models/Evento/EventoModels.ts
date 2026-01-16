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
  public usuario_id!: number | null; // Agora opcional
  public data!: Date;
  public data_inicio!: string | null; // Agora opcional
  public data_fim!: string | null;
  public tipo_evento_id!: number | null; // Agora opcional
  public valor!: number;
  public previsao_recebimento!: Date | null;
  public lucro!: number | null;
  
  public manter_valor_manual!: boolean;
  public link_localizacao!: string | null;

  public local_evento!: string | null;
  public cidade_evento!: string | null;
  public uf_evento!: string | null;

  public observacoes!: string | null;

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
      allowNull: false, // Obrigatório
    },
    status: {
      type: DataTypes.ENUM(...Object.values(EventoStatusEnum)),
      allowNull: false, // Obrigatório
      defaultValue: EventoStatusEnum.Orcamento,
    },
    cliente_id: {
      type: DataTypes.INTEGER,
      allowNull: false, // Obrigatório
      references: { model: Cliente, key: 'id' },
    },
    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // Agora permite null
      references: { model: Usuario, key: 'id' },
    },
    data: {
      type: DataTypes.DATE,
      allowNull: false, // Obrigatório
    },
    data_inicio: {
      type: DataTypes.DATEONLY,
      allowNull: true, // Agora permite null
    },
    data_fim: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    tipo_evento_id: { 
      type: DataTypes.INTEGER,
      allowNull: true, // Agora permite null
      references: { model: TipoEvento, key: 'id' },
      // Removido defaultValue: 1, pois pode ser null agora
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false, // Obrigatório
    },
    manter_valor_manual: {
      type: DataTypes.BOOLEAN,
      allowNull: false, // Obrigatório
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
      type: DataTypes.STRING(500),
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
    },
    observacoes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'evento',
    timestamps: false,
  }
);

export default Evento;