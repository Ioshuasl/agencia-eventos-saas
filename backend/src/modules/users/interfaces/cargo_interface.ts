/** Cargo interno (`cargos`) — vínculo com `usuarios_admin`. */
export interface CargoAttributes {
  id: number;
  nome: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateCargoInput {
  nome: string;
}

export interface UpdateCargoInput {
  nome?: string;
}

export interface ListCargosFilters {
  search?: string;
}
