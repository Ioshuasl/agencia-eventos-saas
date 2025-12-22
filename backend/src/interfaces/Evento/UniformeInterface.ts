import { Optional } from 'sequelize';

export interface UniformeInterface {
  id: number;
  nome: string;
  foto_url: string | null;
  parte_superior: string | null;
  parte_inferior: string | null;
  calcados: string | null;
  beleza_acessorios: string | null;
}

export interface UniformeCreationInterface extends Optional<UniformeInterface, 'id' | 'foto_url' | 'parte_superior' | 'parte_inferior' | 'calcados' | 'beleza_acessorios'> {}