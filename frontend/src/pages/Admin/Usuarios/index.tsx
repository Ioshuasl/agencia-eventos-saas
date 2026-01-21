'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { 
  Plus, 
  Loader2, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight 
} from 'lucide-react';

import { type UsuarioInterface } from '../../../types/Usuario/UsuarioInterface'; 
import { getUsuarios, deleteUsuario } from '../../../api/Usuario/usuarioService'; 

// Componentes
import UsuarioList from './components/UsuarioList';
import UsuarioFormModal from './components/UsuarioFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import UsuarioFilters, { type FilterState } from './components/UsuarioFilters';

const UsuariosPage = () => {
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filtros Locais
  const [filters, setFilters] = useState<FilterState>({ nome: '', cpf: '' });
  
  // Paginação Local (já que o getUsuarios retorna tudo de uma vez, paginamos no front)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Estados Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [usuarioToDelete, setUsuarioToDelete] = useState<UsuarioInterface | null>(null);

  // Carregar Dados
  const fetchUsuarios = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getUsuarios(); 
      setUsuarios(data);
    } catch (err) {
      toast.error('Erro ao carregar a lista de usuários.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsuarios();
  }, [fetchUsuarios]);

  // Filtragem e Paginação
  const filteredUsuarios = useMemo(() => {
    return usuarios.filter(u => {
      const filtroCpfLimpo = filters.cpf.replace(/\D/g, '');
      const usuarioCpfLimpo = u.cpf ? u.cpf.replace(/\D/g, '') : '';

      const matchNome = !filters.nome || u.nome.toLowerCase().includes(filters.nome.toLowerCase()) || u.username.toLowerCase().includes(filters.nome.toLowerCase());
      const matchCpf = !filtroCpfLimpo || usuarioCpfLimpo.includes(filtroCpfLimpo);

      return matchNome && matchCpf;
    });
  }, [usuarios, filters]);

  const totalPages = Math.ceil(filteredUsuarios.length / itemsPerPage);
  const paginatedUsuarios = filteredUsuarios.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Handlers
  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
    setCurrentPage(1); // Resetar para página 1 ao filtrar
  };

  const resetFilters = () => {
    setFilters({ nome: '', cpf: '' });
    setCurrentPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) setCurrentPage(newPage);
  };

  // CRUD
  const handleOpenCreate = () => {
    setEditingUsuario(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (usuario: UsuarioInterface) => { 
    setEditingUsuario(usuario);
    setIsModalOpen(true);
  };

  const confirmDelete = (id: number) => {
    const usuario = usuarios.find((u) => u.id === id);
    if (usuario) {
      setUsuarioToDelete(usuario);
      setIsConfirmModalOpen(true);
    }
  };

  const handleDelete = async () => {
    if (!usuarioToDelete) return;
    try {
      await deleteUsuario(usuarioToDelete.id); 
      setUsuarios(prev => prev.filter(u => u.id !== usuarioToDelete.id));
      toast.success('Usuário excluído!');
    } catch (err) {
      toast.error('Erro ao excluir o usuário.');
    } finally {
      setIsConfirmModalOpen(false);
      setUsuarioToDelete(null);
    }
  };

  return (
    <div className="w-full min-h-full p-4 md:p-8 space-y-6">
      <title>Usuários</title>
      
      {/* HEADER */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Gestão de Usuários</h1>
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Controle de acesso e equipe interna.</p>
        </div>
        
        <button 
          onClick={handleOpenCreate}
          className="shrink-0 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <Plus className="w-5 h-5 sm:mr-2" />
          <span className="hidden sm:inline">Novo Usuário</span> 
          <span className="sm:hidden">Novo</span> 
        </button>
      </header>

      {/* FILTROS */}
      <UsuarioFilters 
        filters={filters} 
        onFilterChange={handleFilterChange} 
        onResetFilters={resetFilters} 
      />

      {/* MAIN CONTENT */}
      <main>
        {isLoading ? (
          <div className="flex justify-center items-center py-20 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
            <p className="text-gray-500">Carregando usuários...</p>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-end mb-4 px-1">
               <p className="text-sm text-gray-600">
                Total de usuários: <strong>{filteredUsuarios.length}</strong>
               </p>
            </div>

            <UsuarioList
              usuarios={paginatedUsuarios}
              onEdit={handleOpenEdit}
              onDelete={confirmDelete}
            />

            {/* PAGINAÇÃO NATIVA */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button onClick={() => handlePageChange(1)} disabled={currentPage === 1} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronsLeft size={16} /></button>
                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
                <span className="text-sm text-gray-700 font-medium px-4">Página {currentPage} de {totalPages}</span>
                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
                <button onClick={() => handlePageChange(totalPages)} disabled={currentPage === totalPages} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronsRight size={16} /></button>
              </div>
            )}
          </>
        )}
      </main>

      {/* MODAIS */}
      <UsuarioFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => { setIsModalOpen(false); fetchUsuarios(); }}
        usuarioToEdit={editingUsuario}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onConfirm={handleDelete}
        onCancel={() => setIsConfirmModalOpen(false)}
        title="Excluir Usuário"
        message="Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita."
      />
    </div>
  );
};

export default UsuariosPage;