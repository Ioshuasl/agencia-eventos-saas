import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { AvaliacaoInterface, AvaliacaoCreationInterface } from '../../interfaces/Avaliacao/AvaliacaoInterface';
import { AvaliacaoEntidadeEnum } from '../../enum/AvaliacaoEntidadeEnum';

class Avaliacao extends Model<AvaliacaoInterface, AvaliacaoCreationInterface> implements AvaliacaoInterface {
  public id!: number;
  public entidade_tipo!: AvaliacaoEntidadeEnum;
  public entidade_id!: number;
  public nota!: number;
  public comentario!: string | null;
  public readonly data_avaliacao!: Date;
}

Avaliacao.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    entidade_tipo: {
      type: DataTypes.ENUM(...Object.values(AvaliacaoEntidadeEnum)),
      allowNull: false,
    },
    entidade_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    nota: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1, // Replica a restrição CHECK do SQL no nível da aplicação
        max: 5,
      },
    },
    comentario: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    data_avaliacao: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'avaliacao',
    timestamps: true, // Habilitamos para gerenciar o data_avaliacao
    createdAt: 'data_avaliacao', // Mapeamos createdAt para data_avaliacao
    updatedAt: false, // Não há coluna updatedAt
    indexes: [
      {
        name: 'idx_avaliacao_entidade_tipo_id',
        fields: ['entidade_tipo', 'entidade_id'],
      },
    ],
  }
);

export default Avaliacao;