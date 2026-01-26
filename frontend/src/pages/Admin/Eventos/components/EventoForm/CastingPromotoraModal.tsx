import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, Search, UserPlus, Check, Users, AlertCircle
} from 'lucide-react';
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';

interface CastingPromotoraModalProps {
  isOpen: boolean;
  onClose: () => void;
  allPromotoras: PromotoraInterface[];
  existingPromotoraIds: number[];
  onConfirm: (selectedIds: number[]) => void;
}

const CastingPromotoraModal: React.FC<CastingPromotoraModalProps> = ({ 
  isOpen, onClose, allPromotoras, existingPromotoraIds, onConfirm 
}) => {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const filteredPromotoras = useMemo(() => {
    return allPromotoras.filter(p => {
      const nome = p.nome || '';
      const matchesSearch = nome.toLowerCase().includes(search.toLowerCase());
      const notInEvent = !existingPromotoraIds.includes(p.id);
      return matchesSearch && notInEvent;
    });
  }, [search, allPromotoras, existingPromotoraIds]);

  const toggleSelection = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleConfirm = () => {
    onConfirm(selectedIds);
    setSelectedIds([]);
    setSearch('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl h-[95vh] sm:h-[85vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white/10 text-[#e30613] rounded-xl flex items-center justify-center border border-white/10 shadow-inner">
              <Users size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight">Casting de Promotoras</h2>
              <p className="text-xs text-gray-400">Selecione para adicionar ao evento</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors">
            <X size={18} className="text-gray-300" />
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="px-6 py-4 bg-white border-b border-gray-100 flex flex-col sm:flex-row gap-3 items-center shrink-0 shadow-sm z-10">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por nome..." 
              value={search} 
              autoFocus
              onChange={(e) => setSearch(e.target.value)} 
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#e30613]/20 focus:border-[#e30613] outline-none transition-all placeholder:text-gray-400" 
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
             <span className="text-xs font-bold text-gray-500 uppercase tracking-wide bg-gray-100 px-3 py-2 rounded-lg whitespace-nowrap">
                {filteredPromotoras.length} Disponíveis
             </span>
             {selectedIds.length > 0 && (
               <span className="sm:hidden text-xs font-bold text-[#e30613] bg-red-50 px-3 py-2 rounded-lg border border-red-100">
                 {selectedIds.length} selecionadas
               </span>
             )}
          </div>
        </div>

        {/* LIST / GRID */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 custom-scrollbar">
          {filteredPromotoras.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
              <AlertCircle size={48} className="mb-3" />
              <p className="font-medium">Nenhuma promotora encontrada.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredPromotoras.map(promotora => {
                const isSelected = selectedIds.includes(promotora.id);
                return (
                  <div 
                    key={promotora.id} 
                    onClick={() => toggleSelection(promotora.id)} 
                    className={cn(
                      "cursor-pointer relative flex items-center p-4 rounded-xl border transition-all duration-200 select-none group",
                      isSelected 
                        ? "bg-red-50/50 border-[#e30613] shadow-[0_0_0_1px_#e30613]" 
                        : "bg-white border-gray-200 hover:border-gray-300 hover:shadow-md active:scale-[0.98]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        {/* Avatar Placeholder */}
                        <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border transition-colors shrink-0",
                            isSelected ? "bg-[#e30613] text-white border-[#e30613]" : "bg-gray-100 text-gray-500 border-gray-200"
                        )}>
                            {promotora.nome.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className={cn("text-sm font-semibold truncate", isSelected ? "text-[#e30613]" : "text-gray-700")}>
                                {promotora.nome}
                            </h4>
                            <p className="text-[10px] text-gray-400 truncate">Clique para selecionar</p>
                        </div>
                    </div>

                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ml-2",
                      isSelected 
                        ? "bg-[#e30613] border-[#e30613] text-white scale-100" 
                        : "border-gray-200 text-transparent bg-transparent scale-90 opacity-50 group-hover:opacity-100 group-hover:scale-100"
                    )}>
                      <Check size={12} strokeWidth={3} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-6 py-5 bg-white border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center shrink-0 gap-4">
          <div className="hidden sm:block text-sm text-gray-500">
            <span className="font-bold text-[#e30613] text-lg mr-1">{selectedIds.length}</span> 
            promotoras selecionadas
          </div>
          
          <div className="flex w-full sm:w-auto gap-3">
            <Button 
                type="button"
                variant="ghost" 
                onClick={onClose}
                className="flex-1 sm:flex-none text-gray-500 hover:text-gray-900 h-12 sm:h-10"
            >
              Cancelar
            </Button>
            <Button 
              type="button"
              onClick={handleConfirm} 
              disabled={selectedIds.length === 0}
              className="flex-1 sm:flex-none bg-[#e30613] hover:bg-[#e30613]/90 text-white min-w-[140px] rounded-xl font-bold uppercase tracking-wide text-xs h-12 sm:h-10 shadow-lg shadow-red-100"
            >
              <UserPlus size={16} className="mr-2" />
              Adicionar ({selectedIds.length})
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CastingPromotoraModal;