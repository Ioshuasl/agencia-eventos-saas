import type { MulterMemoryFile } from '../../../shared/integrations/storage/index.js';
import type { MembroFotoTipo } from '../enum/membro_foto_tipo_enum.js';

export interface MembroFotoAttributes {
  id: number;
  membro_id: number;
  tipo: MembroFotoTipo;
  foto_url: string;
  ordem: number | null;
  created_at: Date;
}

export interface CreateMembroFotoInput {
  membro_id: number;
  tipo: MembroFotoTipo;
  foto_url: string;
  ordem?: number | null;
}

export interface ListMembroFotosFilters {
  tipo?: MembroFotoTipo;
}

export interface CadastroMembroFotoFiles {
  rosto?: MulterMemoryFile[];
  corpo_inteiro?: MulterMemoryFile[];
}
