import { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  MapPin, 
  Star, 
  Filter, 
  ChevronDown, 
  ChevronUp,
  Tag
} from "lucide-react";
import { ufsBrasil } from "@/constants/ufsBrasil";
import { getCategorias, type CategoriaFornecedor } from "@/api/Fornecedor/CategoriaService";

export interface FilterState {
  search: string;
  cidade: string;
  estado: string;
  categoria_id: string;
  avaliacao: string;
}

interface FornecedorFiltersProps {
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

const FornecedorFilters = ({ filters, onFilterChange, onResetFilters }: FornecedorFiltersProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [categorias, setCategorias] = useState<CategoriaFornecedor[]>([]);

  // Carregar categorias para o filtro
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const data = await getCategorias();
        setCategorias(data);
      } catch (error) {
        console.error("Erro ao carregar categorias", error);
      }
    };
    fetchCats();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onFilterChange(name as keyof FilterState, value);
  };

  // Contagem de filtros ativos
  const activeFiltersCount = Object.entries(filters).filter(([key, val]) => {
    if (key === 'estado' || key === 'avaliacao' || key === 'categoria_id') return val !== 'all';
    return val !== '';
  }).length;
  
  const hasActiveFilters = activeFiltersCount > 0;

  // Estilos Comuns
  const wrapperClass = "relative group";
  const iconClass = "absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#e30613] transition-colors h-4 w-4 pointer-events-none";
  const inputClass = "w-full bg-gray-50 text-gray-700 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder-gray-400 appearance-none";
  const selectInputClass = "w-full bg-gray-50 text-gray-700 border border-gray-200 rounded-lg pl-5 pr-4 py-2.5 text-sm outline-none focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder-gray-400 appearance-none";
  const labelClass = "block text-xs font-semibold text-gray-500 mb-1.5 ml-1";

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden transition-all duration-300">
      
      {/* HEADER */}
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
            
            {/* 1. Busca */}
            <div className={`${wrapperClass} lg:col-span-2`}>
                <label htmlFor="search" className={labelClass}>Pesquisar</label>
                <div className="relative">
                    <Search className={iconClass} />
                    <input
                      id="search"
                      name="search"
                      type="text"
                      placeholder="Nome, CNPJ ou Telefone..."
                      value={filters.search}
                      onChange={handleInputChange}
                      className={inputClass}
                    />
                </div>
            </div>

            {/* 2. Categoria */}
            <div className={wrapperClass}>
              <label htmlFor="categoria_id" className={labelClass}>Categoria</label>
              <div className="relative">
                <Tag className={iconClass} />
                <select 
                  name="categoria_id"
                  id="categoria_id"
                  value={filters.categoria_id} 
                  onChange={handleInputChange}
                  className={`${inputClass} pr-8 cursor-pointer`}
                >
                  <option value="all">Todas as Categorias</option>
                  {categorias.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>{cat.nome}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              </div>
            </div>

            {/* 3. Avaliação */}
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

            {/* 4. Localização (Cidade/UF) */}
            <div className="grid grid-cols-3 gap-2 lg:col-span-2">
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

          </div>
        </div>
      )}
    </div>
  );
};

export default FornecedorFilters;