// src/pages/Admin/Fornecedores/components/FornecedorFilters.tsx

import { useEffect, useState } from "react";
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
import { getCategorias, type CategoriaFornecedor } from "@/api/Fornecedor/CategoriaService"; // Importe o service criado

export interface FilterState {
  search: string;
  cidade: string;
  estado: string;
  categoria_id: string; // <--- Novo Estado
  avaliacao: string;
}

interface FornecedorFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const ratingOptions = [
  { value: "all", label: "Todas Avaliações" },
  { value: "5", label: "5 estrelas" },
  { value: "4", label: "4+ estrelas" },
  { value: "3", label: "3+ estrelas" },
  { value: "0", label: "Sem avaliação" },
];

const FornecedorFilters = ({ filters, onFilterChange, onResetFilters }: FornecedorFiltersProps) => {
  const [categorias, setCategorias] = useState<CategoriaFornecedor[]>([]);

  // Busca as categorias ao carregar o componente
  useEffect(() => {
    const fetchCategorias = async () => {
      try {
        const data = await getCategorias();
        setCategorias(data);
      } catch (error) {
        console.error("Erro ao carregar categorias para o filtro", error);
      }
    };
    fetchCategorias();
  }, []);
  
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
        
        {/* BUSCA UNIFICADA */}
        <div className="flex-1 w-full relative">
            <div className="absolute left-3 top-[34px] text-gray-400 pointer-events-none">
                <SearchIcon className="w-4 h-4" />
            </div>
            <Input
              label="Pesquisar"
              id="search"
              name="search"
              placeholder="Nome, CNPJ ou Telefone..."
              value={filters.search}
              onChange={handleInputChange}
              className="pl-9 bg-white"
            />
        </div>

        {/* --- NOVO FILTRO: CATEGORIA --- */}
        <div className="w-full lg:w-[180px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
          <Select 
            value={filters.categoria_id} 
            onValueChange={(value) => handleSelectChange('categoria_id', value)}
          >
            <SelectTrigger className="w-full bg-white">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categorias.map((cat) => (
                <SelectItem key={cat.id} value={String(cat.id)}>
                  {cat.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {/* ----------------------------- */}

        {/* Cidade */}
        <div className="w-full lg:w-[180px]">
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
        <div className="w-full lg:w-[90px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">UF</label>
          <Select 
            value={filters.estado} 
            onValueChange={(value) => handleSelectChange('estado', value)}
          >
            <SelectTrigger className="w-full bg-white">
              <SelectValue placeholder="UF" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {ufsBrasil.map((uf) => (
                <SelectItem key={uf.sigla} value={uf.sigla}>{uf.sigla}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Avaliação */}
        <div className="w-full lg:w-[160px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">Avaliação</label>
          <Select 
            value={filters.avaliacao} 
            onValueChange={(value) => handleSelectChange('avaliacao', value)}
          >
            <SelectTrigger className="w-full bg-white">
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

export default FornecedorFilters;