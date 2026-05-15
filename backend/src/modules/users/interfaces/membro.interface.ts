/** Tipo de vínculo do membro com a empresa (`membros.tipo`). */
export type MembroTipo = 'freelancer' | 'fixo';

/** Extensão de perfil operacional / freelancer ligada a `users`. */
export interface MembroAttributes {
  id: number;
  user_id: number;
  nome: string;
  cpf: string;
  telefone: string | null;
  tipo: MembroTipo;
  /** FK futura ao módulo `equipe` (`funcoes.id`); apenas coluna por enquanto. */
  funcao_padrao_id: number | null;
  observacoes: string | null;
  created_at?: Date;
  updated_at?: Date;
}
