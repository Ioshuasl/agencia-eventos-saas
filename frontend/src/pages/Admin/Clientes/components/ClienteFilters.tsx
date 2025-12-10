import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { XIcon, SearchIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ufsBrasil } from "@/constants/ufsBrasil";

export interface FilterState {
  search: string; // Unificado
  cidade: string;
  estado: string;
  avaliacao: string;
}

interface ClienteFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const ratingOptions = [
  { value: "all", label: "Todas" },
  { value: "5", label: "5 estrelas" },
  { value: "4", label: "4+ estrelas" },
  { value: "3", label: "3+ estrelas" },
  { value: "0", label: "Sem avaliação" },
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
    <div className="p-4 bg-white shadow-md rounded-lg mb-6 border border-gray-100">
      <div className="flex flex-col lg:flex-row gap-3 items-end">
        
        {/* BUSCA UNIFICADA (Nome Fantasia, Representante, CNPJ, Tel) */}
        <div className="flex-1 w-full relative">
            <div className="absolute left-3 top-[34px] text-gray-400 pointer-events-none">
                <SearchIcon className="w-4 h-4" />
            </div>
            <Input
              label="Pesquisar"
              id="search"
              name="search"
              placeholder="Nome, CNPJ, Representante ou Telefone..."
              value={filters.search}
              onChange={handleInputChange}
              className="pl-9 bg-white"
            />
        </div>

        {/* Cidade */}
        <div className="w-full lg:w-[200px]">
            <Input
              label="Cidade"
              id="cidade"
              name="cidade"
              placeholder="Cidade..."
              value={filters.cidade}
              onChange={handleInputChange}
              className="bg-white"
            />
        </div>
        
        {/* Estado */}
        <div className="w-full lg:w-[100px]">
          <label htmlFor="estado" className="block text-sm font-medium text-gray-700 mb-1">UF</label>
          <Select 
            value={filters.estado} 
            onValueChange={(value) => handleSelectChange('estado', value)}
          >
            <SelectTrigger id="estado" className="w-full bg-white">
              <SelectValue placeholder="UF" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tod</SelectItem>
              {ufsBrasil.map((uf) => (
                <SelectItem key={uf.sigla} value={uf.sigla}>{uf.sigla}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Avaliação */}
        <div className="w-full lg:w-[160px]">
          <label htmlFor="avaliacao" className="block text-sm font-medium text-gray-700 mb-1">Avaliação</label>
          <Select 
            value={filters.avaliacao} 
            onValueChange={(value) => handleSelectChange('avaliacao', value)}
          >
            <SelectTrigger id="avaliacao" className="w-full bg-white">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              {ratingOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* Botão Limpar */}
        <div className="pb-[2px]">
          <Button
            type="button"
            variant="ghost"
            onClick={onResetFilters}
            className="text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100"
            title="Limpar Filtros"
          >
            <XIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ClienteFilters;