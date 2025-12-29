import { useState, useEffect } from 'react';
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
import { SituacaoPromotoraEnum } from "../../../../enum/SituacaoPromotoraEnum";
import { getPerfisPromotora } from '@/api/Promotora/PerfilPromotoraService'; // Importe o novo serviço
import { toast } from 'react-toastify';

export interface FilterState {
  search: string;
  cidade: string;
  estado: string;
  avaliacao: string;
  situacao: string;
  perfilId: string; // <-- Novo campo no estado
}

interface PromotoraFiltersProps {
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

const PromotoraFilters = ({ filters, onFilterChange, onResetFilters }: PromotoraFiltersProps) => {
  const [perfis, setPerfis] = useState<{ id: number; nome: string }[]>([]);
  const [isLoadingPerfis, setIsLoadingPerfis] = useState(false);

  // Busca os perfis ao montar o componente
  useEffect(() => {
    const fetchPerfis = async () => {
      setIsLoadingPerfis(true);
      try {
        const data = await getPerfisPromotora();
        setPerfis(data);
      } catch (error) {
        console.error("Erro ao carregar perfis:", error);
        toast.error("Erro ao carregar lista de perfis.");
      } finally {
        setIsLoadingPerfis(false);
      }
    };

    fetchPerfis();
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
            placeholder="Nome, CPF ou Telefone..."
            value={filters.search}
            onChange={handleInputChange}
            className="pl-9 bg-white"
          />
        </div>

        {/* CIDADE */}
        <div className="w-full lg:w-[150px]">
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

        {/* NOVO FILTRO: PERFIL (PUXADO DO BACKEND) */}
        <div className="w-full lg:w-[180px]">
          <label htmlFor="perfilId" className="block text-sm font-medium text-gray-700 mb-1 truncate">Perfil</label>
          <Select
            value={filters.perfilId}
            onValueChange={(value) => handleSelectChange('perfilId', value)}
            disabled={isLoadingPerfis}
          >
            <SelectTrigger id="perfilId" className="w-full bg-white">
              <SelectValue placeholder={isLoadingPerfis ? "Carregando..." : "Todos os Perfis"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Perfis</SelectItem>
              {perfis.map((perfil) => (
                <SelectItem key={perfil.id} value={String(perfil.id)}>
                  {perfil.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* UF */}
        <div className="w-full lg:w-[80px]">
          <label htmlFor="estado" className="block text-sm font-medium text-gray-700 mb-1 truncate">UF</label>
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
                <SelectItem key={uf.sigla} value={uf.sigla}>
                  {uf.sigla}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* SITUAÇÃO */}
        <div className="w-full lg:w-[140px]">
          <label htmlFor="situacao" className="block text-sm font-medium text-gray-700 mb-1 truncate">Situação</label>
          <Select
            value={filters.situacao}
            onValueChange={(value) => handleSelectChange('situacao', value)}
          >
            <SelectTrigger id="situacao" className="w-full bg-white">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value={SituacaoPromotoraEnum.ATIVO}>Ativas</SelectItem>
              <SelectItem value={SituacaoPromotoraEnum.INATIVO}>Inativas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* AVALIAÇÃO */}
        <div className="w-full lg:w-[140px]">
          <label htmlFor="avaliacao" className="block text-sm font-medium text-gray-700 mb-1 truncate">Avaliação</label>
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

        {/* BOTÃO LIMPAR */}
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

export default PromotoraFilters;