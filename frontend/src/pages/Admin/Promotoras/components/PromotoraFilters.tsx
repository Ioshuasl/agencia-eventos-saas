import { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  MapPin, 
  Star, 
  Filter, 
  ChevronDown, 
  ChevronUp,
  Tags
} from "lucide-react";
import { ufsBrasil } from "@/constants/ufsBrasil";
import { SituacaoPromotoraEnum } from "../../../../enum/SituacaoPromotoraEnum";
import { getPerfisPromotora } from '@/api/Promotora/PerfilPromotoraService';
import { toast } from 'sonner';

export interface FilterState {
  search: string;
  cidade: string;
  estado: string;
  avaliacao: string;
  situacao: string;
  perfilId: string;
}

interface PromotoraFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const ratingOptions = [
  { value: "all", label: "Todas as Avaliações" },
  { value: "5", label: "5 Estrelas" },
  { value: "4", label: "4+ Estrelas" },
  { value: "3", label: "3+ Estrelas" },
  { value: "0", label: "Sem Avaliação" },
];

const PromotoraFilters = ({ filters, onFilterChange, onResetFilters }: PromotoraFiltersProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [perfis, setPerfis] = useState<{ id: number; nome: string }[]>([]);

  useEffect(() => {
    const fetchPerfis = async () => {
      try {
        const data = await getPerfisPromotora();
        setPerfis(data);
      } catch (error) {
        console.error("Erro ao carregar perfis:", error);
        toast.error("Erro ao carregar lista de perfis.");
      }
    };
    fetchPerfis();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onFilterChange(name as keyof FilterState, value);
  };

  // Conta filtros ativos
  const activeFiltersCount = Object.entries(filters).filter(([key, val]) => {
    if (key === 'estado' || key === 'avaliacao' || key === 'situacao' || key === 'perfilId') return val !== 'all';
    return val !== '';
  }).length;
  
  const hasActiveFilters = activeFiltersCount > 0;

  // Classes Tailwind compartilhadas (Idêntico ao ClienteFilters)
  const wrapperClass = "relative group";
  const iconClass = "absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#e30613] transition-colors h-4 w-4 pointer-events-none";
  const inputClass = "w-full bg-gray-50 text-gray-700 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder-gray-400 appearance-none";
  const selectInputClass = "w-full bg-gray-50 text-gray-700 border border-gray-200 rounded-lg pl-5 pr-4 py-2.5 text-sm outline-none focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder-gray-400 appearance-none";
  const labelClass = "block text-xs font-semibold text-gray-500 mb-1.5 ml-1";

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden transition-all duration-300">
      
      {/* HEADER (Toggle) */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer bg-white hover:bg-gray-50 transition-colors select-none"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="bg-red-50 p-2 rounded-lg text-[#e30613]">
             <Filter className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-sm text-gray-800 uppercase tracking-wide">
              Filtros
            </h2>
            {hasActiveFilters && (
              <span className="bg-[#e30613] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {activeFiltersCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
            {hasActiveFilters && isExpanded && (
              <button
                onClick={(e) => { e.stopPropagation(); onResetFilters(); }}
                className="text-xs font-medium text-red-600 hover:text-red-800 flex items-center gap-1 px-2 py-1 hover:bg-red-50 rounded-md transition-colors"
              >
                <X size={12} />
                Limpar
              </button>
            )}
            <div className="text-gray-400">
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
        </div>
      </div>

      {/* BODY */}
      {isExpanded && (
        <div className="p-5 pt-0 border-t border-gray-100 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            
            {/* 1. Busca Unificada */}
            <div className={`${wrapperClass} lg:col-span-2`}>
                <label htmlFor="search" className={labelClass}>Pesquisar</label>
                <div className="relative">
                    <Search className={iconClass} />
                    <input
                      id="search"
                      name="search"
                      type="text"
                      placeholder="Nome, CPF ou Instagram..."
                      value={filters.search}
                      onChange={handleInputChange}
                      className={inputClass}
                    />
                </div>
            </div>

             {/* 2. Cidade/Estado */}
             <div className="grid grid-cols-3 gap-2">
                <div className={`${wrapperClass} col-span-2`}>
                    <label htmlFor="cidade" className={labelClass}>Cidade</label>
                    <div className="relative">
                        <MapPin className={iconClass} />
                        <input
                          id="cidade"
                          name="cidade"
                          type="text"
                          placeholder="Cidade..."
                          value={filters.cidade}
                          onChange={handleInputChange}
                          className={inputClass}
                        />
                    </div>
                </div>
                <div className={`${wrapperClass} col-span-1`}>
                    <label htmlFor="estado" className={labelClass}>UF</label>
                    <div className="relative">
                        <select 
                            name="estado" 
                            id="estado"
                            value={filters.estado} 
                            onChange={handleInputChange}
                            className={`${selectInputClass} px-2 cursor-pointer`}
                        >
                            <option value="all">Todas</option>
                            {ufsBrasil.map((uf) => (
                                <option key={uf.sigla} value={uf.sigla}>{uf.sigla}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* 3. Perfil */}
            <div className={wrapperClass}>
              <label htmlFor="perfilId" className={labelClass}>Perfil</label>
              <div className="relative">
                <Tags className={iconClass} />
                <select 
                  name="perfilId"
                  id="perfilId"
                  value={filters.perfilId} 
                  onChange={handleInputChange}
                  className={`${inputClass} pr-8 cursor-pointer`}
                >
                  <option value="all">Todos os Perfis</option>
                  {perfis.map((p) => (
                    <option key={p.id} value={String(p.id)}>{p.nome}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              </div>
            </div>

            {/* 4. Situação */}
            <div className={wrapperClass}>
              <label htmlFor="situacao" className={labelClass}>Situação</label>
              <div className="relative">
                <select 
                  name="situacao"
                  id="situacao"
                  value={filters.situacao} 
                  onChange={handleInputChange}
                  className={`${selectInputClass} cursor-pointer`}
                >
                  <option value="all">Todas</option>
                  <option value={SituacaoPromotoraEnum.ATIVO}>Ativas</option>
                  <option value={SituacaoPromotoraEnum.INATIVO}>Inativas</option>
                </select>
              </div>
            </div>

            {/* 5. Avaliação */}
            <div className={wrapperClass}>
              <label htmlFor="avaliacao" className={labelClass}>Avaliação</label>
              <div className="relative">
                <Star className={iconClass} />
                <select 
                  name="avaliacao"
                  id="avaliacao"
                  value={filters.avaliacao} 
                  onChange={handleInputChange}
                  className={`${inputClass} pr-8 cursor-pointer`}
                >
                  {ratingOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default PromotoraFilters;