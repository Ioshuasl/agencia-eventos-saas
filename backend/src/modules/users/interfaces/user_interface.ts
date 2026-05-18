/** Tipo de conta no sistema (`users.tipo`). */
export type UserTipo = 'ADMIN' | 'MEMBRO';

/** Atributos persistentes da tabela `users`. */
export interface UserAttributes {
  id: number;
  email: string;
  senha_hash: string;
  tipo: UserTipo;
  ativo: boolean;
  /** Controlado pelo Sequelize quando `underscored: true` */
  created_at?: Date;
  updated_at?: Date;
}
