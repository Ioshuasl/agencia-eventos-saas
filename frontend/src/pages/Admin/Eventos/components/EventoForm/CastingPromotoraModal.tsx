import React, { useState, useMemo } from 'react';
import { 
  X, 
  Search, 
  UserPlus, 
  Check, 
  Users,
  MapPinIcon
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/badge";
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

  // Filtra promotoras: busca por nome E remove as que já estão no evento
  const filteredPromotoras = useMemo(() => {
    return allPromotoras.filter(p => {
      const nome = p.nome || '';
      const matchesSearch = nome.toLowerCase().includes(search.toLowerCase());
      const notInEvent = !existingPromotoraIds.includes(p.id);
      
      // Opcional: filtrar apenas ativas se houver status
      // const isActive = p.status === 'Ativo'; 
      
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

  const handleClose = () => {
    setSelectedIds([]);
    setSearch('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-4xl p-0 gap-0 bg-gray-50 overflow-hidden h-[80vh] flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#e30613]/10 text-[#e30613] rounded-xl flex items-center justify-center">
              <Users size={20} />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-gray-800">Casting de Promotoras</DialogTitle>
              <p className="text-xs text-gray-500">Selecione múltiplas profissionais para o evento</p>
            </div>
          </div>
          {/* O botão X padrão do Dialog já existe, mas podemos customizar se quiser */}
        </div>

        {/* Barra de Ferramentas */}
        <div className="px-6 py-3 bg-white border-b border-gray-100 flex gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Buscar por nome, cidade..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="w-full pl-10 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-[#e30613]/50 outline-none transition-all" 
            />
          </div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {filteredPromotoras.length} Disponíveis
          </div>
        </div>

        {/* Lista de Cards (Grid) */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {filteredPromotoras.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
              <Users size={48} className="mb-2" />
              <p>Nenhuma promotora encontrada.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredPromotoras.map(promotora => {
                const isSelected = selectedIds.includes(promotora.id);
                
                return (
                  <div 
                    key={promotora.id} 
                    onClick={() => toggleSelection(promotora.id)} 
                    className={cn(
                      "cursor-pointer group relative flex items-center p-3 rounded-xl border transition-all duration-200",
                      isSelected 
                        ? "bg-white border-[#e30613] shadow-[0_0_0_1px_#e30613] shadow-red-100" 
                        : "bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm"
                    )}
                  >

                    {/* Dados */}
                    <div className="flex-1 min-w-0">
                      <h4 className={cn(
                        "text-sm font-bold truncate transition-colors",
                        isSelected ? "text-[#e30613]" : "text-gray-800"
                      )}>
                        {promotora.nome}
                      </h4>
                    </div>

                    {/* Checkbox Visual */}
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ml-2",
                      isSelected 
                        ? "bg-[#e30613] border-[#e30613] text-white" 
                        : "border-gray-200 text-transparent group-hover:border-gray-300"
                    )}>
                      <Check size={14} strokeWidth={3} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-gray-200 flex justify-between items-center">
          <div className="text-sm text-gray-500">
            <span className="font-bold text-[#e30613]">{selectedIds.length}</span> selecionadas
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={handleClose}>
              Cancelar
            </Button>
            <Button 
              onClick={handleConfirm} 
              disabled={selectedIds.length === 0}
              className="bg-[#e30613] hover:bg-[#e30613]/90 text-white min-w-[140px]"
            >
              <UserPlus size={16} className="mr-2" />
              Adicionar ao Evento
            </Button>
          </div>
        </div>

      </DialogContent>
    </Dialog>
  );
};

export default CastingPromotoraModal;