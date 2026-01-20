import { useState } from "react";
import { 
  X, 
  Calendar, 
  Filter, 
  Users, 
  Tag, 
  Activity, 
  ChevronDown, 
  ChevronUp
} from "lucide-react";
import { EventoStatusEnum } from "@/enum/EventoStatusEnum";

// --- Interfaces ---
type ClienteListItem = {
  id: number;
  nome_fantasia: string;
}
type TipoEventoListItem = {
  id: number;
  nome: string;
}

export interface EventoFilterState {
  status?: EventoStatusEnum | string;
  clienteId?: number | string;
  tipoEventoId?: number | string;
  dataInicio?: string;
  dataFim?: string;
}

interface EventoFiltersProps {
  filters: EventoFilterState;
  onFilterChange: (filterName: keyof EventoFilterState, value: string) => void;
  onResetFilters: () => void;
  clientesList: ClienteListItem[];
  tiposEventoList: TipoEventoListItem[];
}

const EventoFilters = ({ 
  filters, 
  onFilterChange, 
  onResetFilters,
  clientesList,
  tiposEventoList 
}: EventoFiltersProps) => {
  
  const [isExpanded, setIsExpanded] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onFilterChange(name as keyof EventoFilterState, value);
  };

  // Contagem de filtros ativos para mostrar badge quando recolhido
  const activeFiltersCount = Object.values(filters).filter(val => val && val !== 'all').length;
  const hasActiveFilters = activeFiltersCount > 0;

  // Styles reutilizáveis
  const wrapperClass = "relative group";
  const iconClass = "absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#e30613] transition-colors h-4 w-4 pointer-events-none";
  const inputClass = "w-full bg-gray-50 text-gray-700 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder-gray-400 appearance-none";
  const labelClass = "block text-xs font-semibold text-gray-500 mb-1.5 ml-1";

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden transition-all duration-300">
      
      {/* --- CABEÇALHO (Clicável para Toggle) --- */}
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
            
            {/* Badge de contador (Só aparece se tiver filtro e estiver fechado OU aberto, você decide. Aqui deixei sempre visível se > 0) */}
            {hasActiveFilters && (
              <span className="bg-[#e30613] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {activeFiltersCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
            {/* Botão de Limpar (Visível apenas se expandido e com filtros, ou sempre se preferir) */}
            {hasActiveFilters && isExpanded && (
              <button
                onClick={(e) => {
                  e.stopPropagation(); // Evita fechar o accordion ao clicar em limpar
                  onResetFilters();
                }}
                className="text-xs font-medium text-red-600 hover:text-red-800 flex items-center gap-1 px-2 py-1 hover:bg-red-50 rounded-md transition-colors"
              >
                <X size={12} />
                Limpar
              </button>
            )}

            {/* Ícone de Expandir/Recolher */}
            <div className="text-gray-400">
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
        </div>
      </div>

      {/* --- CORPO DO FILTRO (Condicional) --- */}
      {isExpanded && (
        <div className="p-5 pt-0 border-t border-gray-100 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mt-4">
            
            {/* 1. Status */}
            <div className={wrapperClass}>
              <label htmlFor="status" className={labelClass}>Status</label>
              <div className="relative">
                <Activity className={iconClass} />
                <select 
                  name="status"
                  id="status"
                  value={filters.status || ''} 
                  onChange={handleInputChange}
                  className={`${inputClass} pr-8 cursor-pointer`}
                >
                  <option value="all">Todos os Status</option>
                  <option value={EventoStatusEnum.Aprovado}>Aprovado</option>
                  <option value={EventoStatusEnum.Orcamento}>Orçamento</option>
                  <option value={EventoStatusEnum.Finalizado}>Finalizado</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              </div>
            </div>

            {/* 2. Cliente */}
            <div className={wrapperClass}>
              <label htmlFor="clienteId" className={labelClass}>Cliente</label>
              <div className="relative">
                <Users className={iconClass} />
                <select 
                  name="clienteId"
                  id="clienteId"
                  value={filters.clienteId || 'all'} 
                  onChange={handleInputChange}
                  className={`${inputClass} pr-8 cursor-pointer`}
                >
                  <option value="all">Todos os Clientes</option>
                  {clientesList.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.nome_fantasia}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              </div>
            </div>

            {/* 3. Tipo de Evento */}
            <div className={wrapperClass}>
              <label htmlFor="tipoEventoId" className={labelClass}>Tipo de Evento</label>
              <div className="relative">
                <Tag className={iconClass} />
                <select 
                  name="tipoEventoId"
                  id="tipoEventoId"
                  value={filters.tipoEventoId || 'all'} 
                  onChange={handleInputChange}
                  className={`${inputClass} pr-8 cursor-pointer`}
                >
                  <option value="all">Todos os Tipos</option>
                  {tiposEventoList.map((tipo) => (
                    <option key={tipo.id} value={tipo.id}>
                      {tipo.nome}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              </div>
            </div>

            {/* 4. Data Início */}
            <div className={wrapperClass}>
              <label htmlFor="dataInicio" className={labelClass}>De (Data Início)</label>
              <div className="relative">
                <Calendar className={iconClass} />
                <input
                  type="date"
                  id="dataInicio"
                  name="dataInicio"
                  value={filters.dataInicio || ''}
                  onChange={handleInputChange}
                  className={`${inputClass} text-gray-600`}
                />
              </div>
            </div>
            
            {/* 5. Data Fim */}
            <div className={wrapperClass}>
              <label htmlFor="dataFim" className={labelClass}>Até (Data Fim)</label>
              <div className="relative">
                <Calendar className={iconClass} />
                <input
                  type="date"
                  id="dataFim"
                  name="dataFim"
                  value={filters.dataFim || ''}
                  onChange={handleInputChange}
                  className={`${inputClass} text-gray-600`}
                />
              </div>
            </div>
          </div>
          
          {/* Botão de Limpar (Rodapé Mobile - Opcional, caso queira um botão grande no final) */}
          {hasActiveFilters && (
             <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end md:hidden">
                <button
                    onClick={onResetFilters}
                    className="text-sm font-medium text-red-600 flex items-center gap-2 bg-red-50 w-full justify-center py-2 rounded-lg"
                >
                    <X size={16} />
                    Limpar Todos os Filtros
                </button>
             </div>
          )}

        </div>
      )}
    </div>
  );
};

export default EventoFilters;