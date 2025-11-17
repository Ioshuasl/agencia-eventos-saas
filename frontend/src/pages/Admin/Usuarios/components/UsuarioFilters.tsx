// src/pages/Admin/Usuarios/components/UsuarioFilters.tsx (Novo Arquivo)

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { XIcon } from "lucide-react";

// Define os tipos de filtros que este componente gerencia
interface FilterState {
  nome: string;
  cpf: string;
}

interface UsuarioFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const UsuarioFilters = ({ filters, onFilterChange, onResetFilters }: UsuarioFiltersProps) => {
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onFilterChange(name as keyof FilterState, value);
  };

  return (
    <div className="p-4 bg-white shadow-md rounded-lg mb-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Filtro Nome */}
        <Input
          label="Nome"
          id="nome"
          name="nome"
          placeholder="Buscar por nome..."
          value={filters.nome}
          onChange={handleInputChange}
        />
        {/* Filtro CPF */}
        <Input
          label="CPF"
          id="cpf"
          name="cpf"
          placeholder="Buscar por CPF..."
          value={filters.cpf}
          onChange={handleInputChange}
        />
        
        {/* Botão de Limpar */}
        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={onResetFilters}
          >
            <XIcon className="w-4 h-4 mr-2" />
            Limpar Filtros
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UsuarioFilters;