import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { XIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ufsBrasil } from "@/constants/ufsBrasil";

// Define os tipos de filtros que este componente gerencia
interface FilterState {
  nome: string;
  cnpj: string;
  cidade: string;
  estado: string;
  avaliacao: string;
}

interface ClienteFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

// Opções para o filtro de avaliação
const ratingOptions = [
  { value: "all", label: "Todas as avaliações" },
  { value: "5", label: "5 estrelas" },
  { value: "4", label: "4 estrelas ou mais" },
  { value: "3", label: "3 estrelas ou mais" },
  { value: "2", label: "2 estrelas ou mais" },
  { value: "1", label: "1 estrela ou mais" },
  { value: "0", label: "Não avaliados" },
];

const ClienteFilters = ({ filters, onFilterChange, onResetFilters }: ClienteFiltersProps) => {
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onFilterChange(name as keyof FilterState, value);
  };

  const handleSelectChange = (filterName: keyof FilterState, value: string) => {
    onFilterChange(filterName, value);
  };

  return (
    <div className="p-4 bg-white shadow-md rounded-lg mb-6">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Filtro Nome Fantasia */}
        <Input
          label="Nome Fantasia"
          id="nome"
          name="nome"
          placeholder="Buscar por nome..."
          value={filters.nome}
          onChange={handleInputChange}
        />
        {/* Filtro CNPJ */}
        <Input
          label="CNPJ"
          id="cnpj"
          name="cnpj"
          placeholder="Buscar por CNPJ..."
          value={filters.cnpj}
          onChange={handleInputChange}
        />
        {/* Filtro Cidade */}
        <Input
          label="Cidade"
          id="cidade"
          name="cidade"
          placeholder="Buscar por cidade..."
          value={filters.cidade}
          onChange={handleInputChange}
        />
        
        {/* Filtro Estado (UF) */}
        <div>
          <label htmlFor="estado" className="block text-sm font-medium text-gray-700">Estado (UF)</label>
          <Select 
            value={filters.estado} 
            onValueChange={(value) => handleSelectChange('estado', value)}
          >
            <SelectTrigger id="estado" className="w-full mt-1 bg-white">
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os estados</SelectItem>
              {ufsBrasil.map((uf) => (
                <SelectItem key={uf.sigla} value={uf.sigla}>
                  {uf.sigla}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Filtro Avaliação */}
        <div>
          <label htmlFor="avaliacao" className="block text-sm font-medium text-gray-700">Avaliação</label>
          <Select 
            value={filters.avaliacao} 
            onValueChange={(value) => handleSelectChange('avaliacao', value)}
          >
            <SelectTrigger id="avaliacao" className="w-full mt-1 bg-white">
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              {ratingOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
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

export default ClienteFilters;