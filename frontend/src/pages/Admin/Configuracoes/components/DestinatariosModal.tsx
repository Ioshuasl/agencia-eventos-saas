import { useState, useEffect } from 'react';
import { X, Search, User, Users, Check, Save, Loader2 } from 'lucide-react';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type GrupoWhatsappInterface } from '@/api/Whatsapp/grupoWhatsappService';

interface DestinatariosModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string; // Ex: "Orçamento Aprovado"
  
  // Dados Disponíveis
  allUsers: UsuarioInterface[];
  allGroups: GrupoWhatsappInterface[];
  
  // Dados Selecionados (Iniciais)
  initialUserIds: number[];
  initialGroupIds: number[];
  
  // Ação de Salvar
  onSave: (userIds: number[], groupIds: number[]) => Promise<void>;
}

export default function DestinatariosModal({
  isOpen,
  onClose,
  title,
  allUsers,
  allGroups,
  initialUserIds,
  initialGroupIds,
  onSave
}: DestinatariosModalProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'groups'>('users');
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Carrega os dados iniciais ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      setSelectedUsers(initialUserIds);
      setSelectedGroups(initialGroupIds);
      setSearchTerm('');
      setActiveTab('users');
    }
  }, [isOpen, initialUserIds, initialGroupIds]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(selectedUsers, selectedGroups);
      onClose();
    } catch (error) {
      // Erro tratado no pai
    } finally {
      setIsSaving(false);
    }
  };

  const toggleUser = (id: number) => {
    setSelectedUsers(prev => 
      prev.includes(id) ? prev.filter(u => u !== id) : [...prev, id]
    );
  };

  const toggleGroup = (id: number) => {
    setSelectedGroups(prev => 
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
  };

  // Filtragem
  const filteredUsers = allUsers.filter(u => 
    u.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (u.numero_telefone && u.numero_telefone.includes(searchTerm))
  );

  const filteredGroups = allGroups.filter(g => 
    g.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[600px] flex flex-col max-h-[85vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Gerenciar Destinatários</h3>
            <p className="text-sm text-gray-500">Notificação: <span className="font-semibold text-gray-700">{title}</span></p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs & Search */}
        <div className="px-6 pt-4 pb-2 space-y-4">
          {/* Custom Tabs */}
          <div className="flex p-1 bg-gray-100 rounded-xl">
            <button
              onClick={() => setActiveTab('users')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'users' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <User className="w-4 h-4" />
              Usuários 
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'users' ? 'bg-gray-100' : 'bg-gray-200'}`}>
                {selectedUsers.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('groups')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'groups' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users className="w-4 h-4" />
              Grupos
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === 'groups' ? 'bg-blue-50 text-blue-700' : 'bg-gray-200'}`}>
                {selectedGroups.length}
              </span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder={activeTab === 'users' ? "Buscar usuário por nome ou telefone..." : "Buscar grupo..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
            />
          </div>
        </div>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto px-6 py-2 custom-scrollbar">
          
          {/* LISTA DE USUÁRIOS */}
          {activeTab === 'users' && (
            <div className="space-y-1">
              {filteredUsers.length === 0 ? (
                <div className="py-8 text-center text-gray-400 text-sm">Nenhum usuário encontrado.</div>
              ) : (
                filteredUsers.map(user => {
                  const isSelected = selectedUsers.includes(user.id);
                  return (
                    <div 
                      key={user.id} 
                      onClick={() => toggleUser(user.id)}
                      className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${
                        isSelected ? 'bg-gray-50 border-gray-300' : 'bg-white border-transparent hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${isSelected ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-500'}`}>
                          {user.nome.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className={`text-sm font-medium ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>{user.nome}</p>
                          <p className="text-xs text-gray-400 font-mono">{user.numero_telefone || 'Sem telefone'}</p>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-green-500 border-green-500' : 'border-gray-300'}`}>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* LISTA DE GRUPOS */}
          {activeTab === 'groups' && (
            <div className="space-y-1">
              {filteredGroups.length === 0 ? (
                <div className="py-8 text-center text-gray-400 text-sm">Nenhum grupo encontrado.</div>
              ) : (
                filteredGroups.map(group => {
                  const isSelected = selectedGroups.includes(group.id);
                  return (
                    <div 
                      key={group.id} 
                      onClick={() => toggleGroup(group.id)}
                      className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${
                        isSelected ? 'bg-blue-50 border-blue-200' : 'bg-white border-transparent hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected ? 'bg-blue-200 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <p className={`text-sm font-medium ${isSelected ? 'text-blue-900' : 'text-gray-600'}`}>{group.nome}</p>
                          <p className="text-[10px] text-gray-400">JID: {group.jid.substring(0, 15)}...</p>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-xl shadow-md shadow-green-200 hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] flex items-center gap-2"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Salvando...' : 'Confirmar Seleção'}
          </button>
        </div>
      </div>
    </div>
  );
}