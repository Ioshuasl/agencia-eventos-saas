/** Representante/sócio de cliente PJ (`clientes_pj_representantes`). */

export interface ClienteRepresentanteAttributes {
  id: number;
  cliente_id: number;
  user_id: number | null;
  nome: string;
  cpf: string;
  telefone: string | null;
  email: string | null;
  cargo: string | null;
  principal: boolean;
  ativo: boolean;
}

export interface CreateClienteRepresentanteInput {
  nome: string;
  cpf: string;
  telefone?: string | null;
  email?: string | null;
  cargo?: string | null;
  principal?: boolean;
  ativo?: boolean;
  user_id?: number | null;
}

export type UpdateClienteRepresentanteInput = Partial<CreateClienteRepresentanteInput>;

export interface ListClienteRepresentantesFilters {
  cliente_id: number;
}
