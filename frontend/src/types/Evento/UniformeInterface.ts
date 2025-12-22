// types/Evento/UniformeInterface.ts

export interface UniformeInterface {
  id: number;
  nome: string;
  foto_url: string | null;
  parte_superior: string | null;
  parte_inferior: string | null;
  calcados: string | null;
  beleza_acessorios: string | null;
}

// Omitimos id e foto_url, e tornamos os demais campos opcionais para aceitar 'undefined' do Zod
export type UniformeCreationPayload = Omit<UniformeInterface, 'id' | 'foto_url'> & {
  parte_superior?: string | null;
  parte_inferior?: string | null;
  calcados?: string | null;
  beleza_acessorios?: string | null;
};