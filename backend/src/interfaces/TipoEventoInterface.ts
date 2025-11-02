// interfaces/TipoEventoInterface.ts

export interface TipoEventoInterface {
  id: number;
  nome: string;
  ativo: boolean;
}

// Interface para criação, omitindo o 'id' que o banco de dados gerencia
export interface TipoEventoCreationInterface extends Omit<TipoEventoInterface, 'id'> {}