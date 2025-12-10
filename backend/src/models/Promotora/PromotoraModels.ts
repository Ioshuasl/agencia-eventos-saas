import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { PromotoraInterface, PromotoraCreationInterface } from '../../interfaces/Promotora/PromotoraInterface';
import { TipoChavePixEnum } from '../../enum/TipoChavePixEnum';
import Endereco from '../Endereco/EnderecoModels';
import EventoPromotora from '../Evento/EventoPromotoraModels';
import PromotoraFoto from './PromotoraFotoModels';
import { ManequimEnum } from '../../enum/ManequimEnum';
import { SituacaoPromotoraEnum } from '../../enum/SituacaoPromotoraEnum';
import PerfilPromotora from './PerfilPromotoraModels';

class Promotora extends Model<PromotoraInterface, PromotoraCreationInterface> implements PromotoraInterface {
  public id!: number;
  public nome!: string;
  public cpf!: string;
  public instagram!: string;
  public telefone!: string;
  public username!: string;
  public senha!: string;
  public possui_carro!: boolean;
  public possui_moto!: boolean;
  public tipo_chave_pix!: TipoChavePixEnum;
  public chave_pix!: string;
  public endereco_id!: number;
  public altura!: number;
  public manequim!: ManequimEnum;
  public data_nascimento!: Date;
  public foto_url!: string | null;
  public situacao!: SituacaoPromotoraEnum;
  declare participacoes?: EventoPromotora[];
  declare fotos_galeria?: PromotoraFoto[];
  declare perfis?: PerfilPromotora[];
}

Promotora.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    cpf: {
      type: new DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    telefone: {
      type: new DataTypes.STRING(20),
      allowNull: false,
    },
    instagram: {
      type: new DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    username: { // <-- ADICIONADO
      type: new DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    senha: { // <-- ADICIONADO
      type: new DataTypes.STRING(255),
      allowNull: false,
    },
    possui_carro: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    possui_moto: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    tipo_chave_pix: {
      type: DataTypes.ENUM(...Object.values(TipoChavePixEnum)), // Usando os valores do Enum
      allowNull: false,
    },
    chave_pix: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    altura: {
      type: DataTypes.INTEGER, // Guardamos em CM (ex: 170)
      allowNull: false,
      comment: 'Altura em centímetros'
    },
    manequim: {
      type: DataTypes.ENUM(...Object.values(ManequimEnum)),
      allowNull: false,
    },
    endereco_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Endereco,
        key: 'id',
      },
    },
    data_nascimento: {
      type: DataTypes.DATEONLY, // Usamos DATEONLY pois não precisamos da hora
      allowNull: false,
    },
    foto_url: {
      type: new DataTypes.STRING(255),
      allowNull: true, // A foto é opcional
    },
    situacao: {
      type: DataTypes.ENUM(...Object.values(SituacaoPromotoraEnum)),
      allowNull: false,
      defaultValue: SituacaoPromotoraEnum.ATIVO // Recomendado ter um valor padrão
    },
  },
  {
    sequelize,
    tableName: 'promotora',
    timestamps: false,
  }
);

export default Promotora;