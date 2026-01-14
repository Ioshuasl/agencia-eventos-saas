import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  Search, 
  UserPlus, 
  Check, 
  Users,
  AlertCircle
} from 'lucide-react';

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';

interface CastingPromotoraModalProps {
  isOpen: boolean;
  onClose: () => void;
  allPromotoras: PromotoraInterface[];
  existingPromotoraIds: number[]; // IDs que já estão no evento para não duplicar
  onConfirm: (selectedIds: number[]) => void;
}

const CastingPromotoraModal: React.FC<CastingPromotoraModalProps> = ({ 
  isOpen, 
  onClose, 
  allPromotoras, 
  existingPromotoraIds,
  onConfirm 
}) => {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Fechar com ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Bloquear scroll do body
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // Filtra promotoras: busca por nome E remove as que já estão no evento
  const filteredPromotoras = useMemo(() => {
    return allPromotoras.filter(p => {
      const nome = p.nome || '';
      const matchesSearch = nome.toLowerCase().includes(search.toLowerCase());
      const notInEvent = !existingPromotoraIds.includes(p.id);
      return matchesSearch && notInEvent;
    });
  }, [search, allPromotoras, existingPromotoraIds]);

  const toggleSelection = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onConfirm(selectedIds);
    setSelectedIds([]); // Limpa seleção
    setSearch(''); // Limpa busca
    onClose();
  };

  if (!isOpen) return null;

  return (
    // 1. OVERLAY (Fundo escuro)
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* 2. CONTAINER (Modal Nativo) */}
      <div 
        className="bg-white w-full max-w-5xl h-[85vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-gray-100 bg-[#1a1a1a] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 text-[#e30613] rounded-xl flex items-center justify-center border border-white/10">
              <Users size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Casting de Promotoras</h2>
              <p className="text-xs text-gray-400">Seleção múltipla para o evento</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* BARRA DE BUSCA */}
        <div className="px-6 py-4 bg-white border-b border-gray-100 flex gap-4 items-center shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar promotora..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#e30613]/20 focus:border-[#e30613] outline-none transition-all placeholder:text-gray-400" 
            />
          </div>
          <div className="text-xs font-bold text-gray-500 uppercase tracking-wide bg-gray-100 px-3 py-1.5 rounded-lg">
            {filteredPromotoras.length} Disponíveis
          </div>
        </div>

        {/* LISTA DE CARDS (Grid) */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50 custom-scrollbar">
          {filteredPromotoras.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
              <AlertCircle size={48} className="mb-2" />
              <p className="font-medium">Nenhuma promotora encontrada.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredPromotoras.map(promotora => {
                const isSelected = selectedIds.includes(promotora.id);
                
                return (
                  <div 
                    key={promotora.id} 
                    onClick={() => toggleSelection(promotora.id)} 
                    className={cn(
                      "cursor-pointer relative flex items-center p-3 rounded-2xl border transition-all duration-200 select-none",
                      isSelected 
                        ? "bg-white border-[#e30613] shadow-[0_0_0_1px_#e30613] shadow-red-100/50" 
                        : "bg-white border-gray-200 hover:border-gray-300 hover:shadow-md"
                    )}
                  >
                    

                    {/* APENAS O NOME */}
                    <div className="flex-1 min-w-0 pr-6">
                      <h4 className={cn(
                        "text-sm font-bold truncate transition-colors",
                        isSelected ? "text-[#e30613]" : "text-gray-700"
                      )}>
                        {promotora.nome}
                      </h4>
                    </div>

                    {/* Checkbox Visual Absoluto */}
                    <div className={cn(
                      "absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                      isSelected 
                        ? "bg-[#e30613] border-[#e30613] text-white" 
                        : "border-gray-300 text-transparent bg-gray-50"
                    )}>
                      <Check size={12} strokeWidth={4} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-6 py-5 bg-white border-t border-gray-100 flex justify-between items-center shrink-0">
          <div className="text-sm text-gray-500 font-medium">
            <span className="font-bold text-[#e30613] text-lg">{selectedIds.length}</span> selecionadas
          </div>
          <div className="flex gap-3">
            <Button 
                type="button"
                variant="ghost" 
                onClick={onClose}
                className="text-gray-500 hover:text-gray-900"
            >
              Cancelar
            </Button>
            <Button 
              type="button"
              onClick={handleConfirm} 
              disabled={selectedIds.length === 0}
              className="bg-[#e30613] hover:bg-[#e30613]/90 text-white min-w-[160px] rounded-xl font-bold uppercase tracking-wide text-xs h-10 shadow-lg shadow-red-100"
            >
              <UserPlus size={16} className="mr-2" />
              Adicionar
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CastingPromotoraModal;