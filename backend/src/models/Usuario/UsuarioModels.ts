import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { UsuarioInterface, UsuarioInterfaceCreationAttributes } from '../../interfaces/Usuario/UsuarioInterface';

class Usuario extends Model<UsuarioInterface, UsuarioInterfaceCreationAttributes> implements UsuarioInterface {
  public id!: number;
  public nome!: string;
  public cpf!: string | null;
  public email!: string;
  public username!: string;
  public senha!: string;
  public numero_telefone!: string | null;
  public configuracao_notificacoes!: Record<string, boolean>;
  

  // Timestamps
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

const configuracaoPadrao = {
  orcamento_aprovado: true,
  promotora_pre_selecionada: true,
  resumo_amanha_equipe: true,
  lembrete_contagem_regressiva: true,
  registro_ponto: true,
  relatorio_fechamento: true,
  financeiro_diario: true,
  financeiro_semanal: true,
  contas_vencidas: true
};

Usuario.init(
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
        unique: true,
        allowNull: true,
    },
    email: {
        type: new DataTypes.STRING(150),
        allowNull: false,
        unique: true,
    },
    username: {
        type: new DataTypes.STRING(100),
        allowNull: false,
        unique: true,
    },
    senha: {
        type: new DataTypes.STRING(255),
        allowNull: false,
    },
    numero_telefone: {
        type: new DataTypes.STRING(11),
        allowNull: true,
        unique: false,
    },
    configuracao_notificacoes: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: configuracaoPadrao,
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'usuario',
    // Mapeia os campos de timestamps para o padrão do seu banco (snake_case)
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default Usuario;