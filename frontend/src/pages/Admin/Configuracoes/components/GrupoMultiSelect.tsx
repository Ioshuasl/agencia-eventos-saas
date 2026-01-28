import { useState, useEffect, useRef } from 'react';
import { Check, ChevronsUpDown, Loader2, Search, Users } from 'lucide-react';
import type { GrupoWhatsappInterface } from '@/types/Whatsapp/GrupoWhatsappInterface';

interface GrupoMultiSelectProps {
  allGroups: GrupoWhatsappInterface[];
  selectedGroupIds: number[];
  onUpdate: (newIds: number[]) => Promise<void>;
  isLoading?: boolean;
}

export function GrupoMultiSelect({ 
  allGroups, 
  selectedGroupIds, 
  onUpdate,
  isLoading = false 
}: GrupoMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Fecha ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredGroups = allGroups.filter(g => 
    g.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (groupId: number) => {
    if (isLoading) return;
    const isSelected = selectedGroupIds.includes(groupId);
    let newIds: number[];

    if (isSelected) {
      newIds = selectedGroupIds.filter((id) => id !== groupId);
    } else {
      newIds = [...selectedGroupIds, groupId];
    }
    onUpdate(newIds);
  };

  const renderTriggerContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center gap-2 text-gray-500">
           <Loader2 className="w-4 h-4 animate-spin text-[#e30613]" />
           <span className="text-xs">Salvando...</span>
        </div>
      );
    }

    if (selectedGroupIds.length === 0) {
      return <span className="text-gray-400 font-normal">Selecionar grupos...</span>;
    }

    const selectedObjs = allGroups.filter(g => selectedGroupIds.includes(g.id));
    const displayLimit = 1;
    const visible = selectedObjs.slice(0, displayLimit);
    const remaining = selectedObjs.length - displayLimit;

    return (
      <div className="flex flex-wrap gap-1.5 items-center">
        {visible.map(g => (
          <span key={g.id} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-100 truncate max-w-[110px]">
            {g.nome}
          </span>
        ))}
        {remaining > 0 && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-500 border border-gray-200">
            +{remaining}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <div
        onClick={() => !isLoading && setIsOpen(!isOpen)}
        className={`
          w-full min-h-[38px] px-3 py-1.5 bg-white border rounded-lg flex items-center justify-between cursor-pointer transition-all
          ${isOpen ? 'border-blue-500 ring-1 ring-blue-500/20 shadow-sm' : 'border-gray-200 hover:border-gray-300'}
          ${isLoading ? 'opacity-70 cursor-not-allowed bg-gray-50' : ''}
        `}
      >
        <div className="flex-1 text-xs select-none overflow-hidden flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          {renderTriggerContent()}
        </div>
        <ChevronsUpDown className="w-4 h-4 text-gray-400 ml-2 shrink-0" />
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 w-full bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 flex flex-col max-h-[250px]">
          <div className="p-2 border-b border-gray-100 bg-white sticky top-0">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar grupo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50 border border-transparent rounded-lg focus:bg-white focus:border-blue-500/30 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition-all text-gray-700"
              />
            </div>
          </div>

          <div className="overflow-y-auto p-1 custom-scrollbar">
            {filteredGroups.length === 0 ? (
              <div className="py-4 text-center text-gray-400">
                <p className="text-xs">Nenhum grupo.</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {filteredGroups.map((group) => {
                  const isSelected = selectedGroupIds.includes(group.id);
                  return (
                    <div
                      key={group.id}
                      onClick={() => handleSelect(group.id)}
                      className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors text-xs
                        ${isSelected ? 'bg-blue-50 text-gray-900' : 'hover:bg-gray-50 text-gray-600'}
                      `}
                    >
                      <div className={`
                        w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0
                        ${isSelected ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'}
                      `}>
                        {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                      </div>
                      <span className={`font-medium truncate ${isSelected ? 'text-blue-700' : ''}`}>
                        {group.nome}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}