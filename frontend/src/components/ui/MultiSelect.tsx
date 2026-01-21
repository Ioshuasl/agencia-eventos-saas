import { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, X, Search } from 'lucide-react';
import { cn } from "@/lib/utils";

interface Option {
  id: number;
  label: string;
}

interface MultiSelectProps {
  label: string;
  options: Option[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  onManageClick?: () => void; // Para abrir o modal de "Gerenciar" (opcional)
  manageLabel?: string;
}

export const MultiSelect = ({ 
  label, 
  options, 
  selectedIds, 
  onChange, 
  placeholder = "Selecione...",
  onManageClick,
  manageLabel = "Gerenciar"
}: MultiSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Fecha ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleSelection = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter(item => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const filteredOptions = options.filter(opt => 
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  // Estilos base (mesmo do seu input padrão)
  const inputBaseClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all";

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {/* Header com Label e Botão de Gerenciar */}
      <div className="flex justify-between items-center mb-1.5">
        <label className="block text-[11px] md:text-xs font-semibold text-gray-600 uppercase tracking-wide truncate">
          {label}
        </label>
        {onManageClick && (
          <button 
            type="button" 
            onClick={onManageClick} 
            className="text-xs text-blue-600 hover:underline font-medium"
          >
            {manageLabel}
          </button>
        )}
      </div>

      {/* Trigger / Input Fake */}
      <div 
        className={cn(inputBaseClass, "cursor-pointer flex items-center justify-between min-h-[42px] h-auto")}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex flex-wrap gap-1.5">
          {selectedIds.length > 0 ? (
            <span className="text-gray-700 font-medium">
              {selectedIds.length} selecionado{selectedIds.length > 1 ? 's' : ''}
            </span>
          ) : (
            <span className="text-gray-400">{placeholder}</span>
          )}
        </div>
        <ChevronDown size={16} className={cn("text-gray-400 transition-transform", isOpen && "rotate-180")} />
      </div>

      {/* Tags Visíveis (Fora do input para não poluir) */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedIds.map(id => {
            const item = options.find(o => o.id === id);
            if (!item) return null;
            return (
              <span key={id} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 border border-gray-200 text-xs text-gray-700 font-medium animate-in fade-in zoom-in-95 duration-200">
                {item.label}
                <button 
                  type="button" 
                  onClick={() => toggleSelection(id)}
                  className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full p-0.5 transition-colors"
                >
                  <X size={12} />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Dropdown Lista */}
      {isOpen && (
        <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-50 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Campo de Busca Interno */}
          <div className="p-2 border-b border-gray-100 sticky top-0 bg-white z-10">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
              <input 
                autoFocus
                type="text"
                placeholder="Filtrar opções..."
                className="w-full bg-gray-50 border border-gray-200 rounded-md pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#e30613] focus:bg-white transition-colors"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()} 
              />
            </div>
          </div>

          {/* Lista de Opções */}
          <div className="max-h-60 overflow-y-auto p-1 custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map(option => {
                const isSelected = selectedIds.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => toggleSelection(option.id)}
                    className={cn(
                      "w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between transition-colors mb-0.5",
                      isSelected ? "bg-red-50 text-red-700 font-medium" : "hover:bg-gray-50 text-gray-600"
                    )}
                  >
                    {option.label}
                    {isSelected && <Check size={14} className="text-[#e30613]" />}
                  </button>
                );
              })
            ) : (
              <div className="p-4 text-center text-xs text-gray-400 italic">
                Nenhuma opção encontrada.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};