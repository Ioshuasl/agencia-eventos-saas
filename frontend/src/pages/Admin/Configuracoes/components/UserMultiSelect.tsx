import { useState, useEffect, useRef } from 'react';
import { Check, ChevronsUpDown, Loader2, Search } from 'lucide-react';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';

interface UserMultiSelectProps {
  allUsers: UsuarioInterface[];
  selectedUserIds: number[];
  onUpdate: (newIds: number[]) => Promise<void>;
  isLoading?: boolean;
}

export function UserMultiSelect({ 
  allUsers, 
  selectedUserIds, 
  onUpdate,
  isLoading = false 
}: UserMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  // Foca no input ao abrir
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Filtra usuários pela busca
  const filteredUsers = allUsers.filter(user => 
    user.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.numero_telefone && user.numero_telefone.includes(searchTerm))
  );

  const handleSelect = (userId: number) => {
    if (isLoading) return;
    const isSelected = selectedUserIds.includes(userId);
    let newIds: number[];

    if (isSelected) {
      newIds = selectedUserIds.filter((id) => id !== userId);
    } else {
      newIds = [...selectedUserIds, userId];
    }
    onUpdate(newIds);
  };

  // Lógica para exibição do texto no Trigger
  const renderTriggerContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center gap-2 text-gray-500">
           <Loader2 className="w-4 h-4 animate-spin text-[#e30613]" />
           <span className="text-xs">Atualizando...</span>
        </div>
      );
    }

    if (selectedUserIds.length === 0) {
      return <span className="text-gray-400 font-normal">Selecionar usuários...</span>;
    }

    // Pega os objetos de usuário selecionados para mostrar nomes
    const selectedUsersObjects = allUsers.filter(u => selectedUserIds.includes(u.id));
    
    // Mostra até 2 nomes, depois resume
    const displayLimit = 2;
    const visibleUsers = selectedUsersObjects.slice(0, displayLimit);
    const remainingCount = selectedUsersObjects.length - displayLimit;

    return (
      <div className="flex flex-wrap gap-1.5 items-center">
        {visibleUsers.map(u => (
          <span key={u.id} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-700 border border-gray-200">
            {u.nome.split(' ')[0]} {/* Apenas primeiro nome para economizar espaço */}
          </span>
        ))}
        {remainingCount > 0 && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-500 border border-gray-200">
            +{remainingCount}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      
      {/* Trigger Button */}
      <div
        onClick={() => !isLoading && setIsOpen(!isOpen)}
        className={`
          w-full min-h-[38px] px-3 py-1.5 bg-white border rounded-lg flex items-center justify-between cursor-pointer transition-all
          ${isOpen ? 'border-[#e30613] ring-1 ring-[#e30613]/20 shadow-sm' : 'border-gray-200 hover:border-gray-300'}
          ${isLoading ? 'opacity-70 cursor-not-allowed bg-gray-50' : ''}
        `}
      >
        <div className="flex-1 text-xs select-none overflow-hidden">
          {renderTriggerContent()}
        </div>
        <ChevronsUpDown className="w-4 h-4 text-gray-400 ml-2 shrink-0" />
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 w-full bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 flex flex-col max-h-[300px]">
          
          {/* Search Header */}
          <div className="p-2 border-b border-gray-100 sticky top-0 bg-white z-10">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Buscar por nome ou telefone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50 border border-transparent rounded-lg focus:bg-white focus:border-[#e30613]/30 focus:outline-none focus:ring-2 focus:ring-[#e30613]/10 transition-all placeholder:text-gray-400 text-gray-700"
              />
            </div>
          </div>

          {/* User List */}
          <div className="overflow-y-auto p-1 custom-scrollbar">
            {filteredUsers.length === 0 ? (
              <div className="py-6 text-center text-gray-400">
                <p className="text-xs">Nenhum usuário encontrado.</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {filteredUsers.map((user) => {
                  const isSelected = selectedUserIds.includes(user.id);
                  return (
                    <div
                      key={user.id}
                      onClick={() => handleSelect(user.id)}
                      className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors text-xs
                        ${isSelected ? 'bg-red-50 text-gray-900' : 'hover:bg-gray-50 text-gray-600'}
                      `}
                    >
                      {/* Checkbox Visual */}
                      <div className={`
                        w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0
                        ${isSelected ? 'bg-[#e30613] border-[#e30613]' : 'bg-white border-gray-300'}
                      `}>
                        {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                      </div>

                      <div className="flex flex-col truncate">
                        <span className={`font-medium truncate ${isSelected ? 'text-[#e30613]' : ''}`}>
                          {user.nome}
                        </span>
                        {user.numero_telefone && (
                          <span className="text-[10px] text-gray-400 font-mono">
                            {user.numero_telefone}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer (Opcional - Info de contagem) */}
          <div className="px-3 py-2 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-400 flex justify-between">
             <span>{selectedUserIds.length} selecionado(s)</span>
             <span>Total: {allUsers.length}</span>
          </div>

        </div>
      )}
    </div>
  );
}