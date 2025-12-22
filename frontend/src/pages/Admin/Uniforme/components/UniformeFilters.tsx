import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { XIcon } from "lucide-react";

interface FilterState {
  nome: string;
}

interface UniformeFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const UniformeFilters = ({ filters, onFilterChange, onResetFilters }: UniformeFiltersProps) => {
  return (
    <div className="p-4 bg-white shadow-md rounded-lg mb-6">
      <div className="flex gap-4 items-end">
        <div className="flex-1">
          <Input
            label="Nome do Uniforme"
            id="nome"
            name="nome"
            placeholder="Buscar por nome (ex: Recepção Gala)..."
            value={filters.nome}
            onChange={(e) => onFilterChange('nome', e.target.value)}
          />
        </div>
        
        <Button
          type="button"
          variant="outline"
          onClick={onResetFilters}
          className="h-10"
        >
          <XIcon className="w-4 h-4 mr-2" />
          Limpar
        </Button>
      </div>
    </div>
  );
};

export default UniformeFilters;