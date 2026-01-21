import { useState } from 'react';
import { 
  X, 
  Filter, 
  ChevronDown, 
  ChevronUp,
  User,
  CreditCard
} from "lucide-react";

export interface FilterState {
  nome: string;
  cpf: string;
}

interface UsuarioFiltersProps {
  filters: FilterState;
  onFilterChange: (filterName: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const UsuarioFilters = ({ filters, onFilterChange, onResetFilters }: UsuarioFiltersProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Verifica se há filtros ativos
  const hasActiveFilters = filters.nome.length > 0 || filters.cpf.length > 0;

  // Estilos compartilhados
  const wrapperClass = "relative group";
  const iconClass = "absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#e30613] transition-colors h-4 w-4 pointer-events-none";
  const inputClass = "w-full bg-gray-50 text-gray-700 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder-gray-400 appearance-none";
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
                Ativos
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            
            {/* Nome */}
            <div className={wrapperClass}>
                <label htmlFor="nome" className={labelClass}>Nome ou Username</label>
                <div className="relative">
                    <User className={iconClass} />
                    <input
                      id="nome"
                      name="nome"
                      type="text"
                      placeholder="Buscar por nome..."
                      value={filters.nome}
                      onChange={(e) => onFilterChange('nome', e.target.value)}
                      className={inputClass}
                    />
                </div>
            </div>

            {/* CPF */}
            <div className={wrapperClass}>
                <label htmlFor="cpf" className={labelClass}>CPF</label>
                <div className="relative">
                    <CreditCard className={iconClass} />
                    <input
                      id="cpf"
                      name="cpf"
                      type="text"
                      placeholder="000.000.000-00"
                      value={filters.cpf}
                      onChange={(e) => onFilterChange('cpf', e.target.value)}
                      className={inputClass}
                    />
                </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default UsuarioFilters;