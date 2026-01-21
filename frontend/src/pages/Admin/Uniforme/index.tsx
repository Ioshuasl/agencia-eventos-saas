'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { 
  PlusIcon, 
  Loader2, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight 
} from 'lucide-react';

import { type UniformeInterface } from '../../../types/Evento/UniformeInterface';
import { getUniformes, deleteUniforme, type PaginationInfo } from '../../../api/Evento/UniformeService';

// Componentes
import UniformeList from './components/UniformeList';
import UniformeFormModal from './components/UniformeFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import UniformeFilters, { type FilterState } from './components/UniformeFilters';

const UniformesPage = () => {
  const [uniformes, setUniformes] = useState<UniformeInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [meta, setMeta] = useState<PaginationInfo | null>(null);

  // Estados de Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUniforme, setEditingUniforme] = useState<UniformeInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [uniformeToDelete, setUniformeToDelete] = useState<number | null>(null);

  const [filters, setFilters] = useState({ 
    search: '',
    page: 1,
    limit: 10
  });

  const fetchUniformes = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getUniformes({
        page: filters.page,
        limit: filters.limit,
        search: filters.search
      });
      setUniformes(response.data);
      setMeta(response.meta);
    } catch (err) {
      toast.error('Erro ao carregar uniformes.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => { 
    fetchUniformes(); 
  }, [fetchUniformes]);

  // Handlers
  // CORREÇÃO AQUI: Alterado 'filterName' para '_' pois não é usado
  const handleFilterChange = (_: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, search: value, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({ search: '', page: 1, limit: 10 });
  };

  const handlePageChange = (newPage: number) => {
    if (meta && newPage >= 1 && newPage <= meta.totalPages) {
        setFilters(prev => ({ ...prev, page: newPage }));
    }
  };

  // CRUD Handlers
  const handleOpenCreate = () => {
    setEditingUniforme(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (uniforme: UniformeInterface) => {
    setEditingUniforme(uniforme);
    setIsModalOpen(true);
  };

  const handleConfirmDelete = (id: number) => {
    setUniformeToDelete(id);
    setIsConfirmModalOpen(true);
  };

  const handleDelete = async () => {
    if (!uniformeToDelete) return;
    try {
      await deleteUniforme(uniformeToDelete);
      toast.success('Uniforme removido com sucesso!');
      fetchUniformes();
    } catch {
      toast.error('Erro ao remover uniforme.');
    } finally { 
      setIsConfirmModalOpen(false); 
      setUniformeToDelete(null);
    }
  };

  return (
    <div className="w-full min-h-full p-4 md:p-8 space-y-6">
      <title>Uniformes</title>
      
      {/* HEADER */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Gestão de Uniformes</h1>
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Padronização visual e vestimenta.</p>
        </div>
        
        <button 
          onClick={handleOpenCreate}
          className="shrink-0 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <PlusIcon className="w-5 h-5 sm:mr-2" />
          <span className="hidden sm:inline">Novo Uniforme</span> 
          <span className="sm:hidden">Novo</span> 
        </button>
      </header>

      {/* FILTROS */}
      <UniformeFilters 
        filters={{ nome: filters.search }} 
        onFilterChange={handleFilterChange} 
        onResetFilters={resetFilters} 
      />

      {/* CONTEÚDO PRINCIPAL */}
      <main>
        {isLoading ? (
          <div className="flex justify-center items-center py-20 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
            <p className="text-gray-500">Carregando uniformes...</p>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-end mb-4 px-1">
               <p className="text-sm text-gray-600">
                Total de registros: <strong>{meta?.totalItems || 0}</strong>
               </p>
            </div>

            <UniformeList 
              uniformes={uniformes} 
              onEdit={handleOpenEdit} 
              onDelete={handleConfirmDelete} 
            />

            {/* PAGINAÇÃO NATIVA */}
            {meta && meta.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={filters.page === 1}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(filters.page - 1)}
                  disabled={filters.page === 1}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                </button>
                
                <span className="text-sm text-gray-700 font-medium px-4">
                  Página {filters.page} de {meta.totalPages}
                </span>

                <button
                  onClick={() => handlePageChange(filters.page + 1)}
                  disabled={filters.page === meta.totalPages}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(meta.totalPages)}
                  disabled={filters.page === meta.totalPages}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronsRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <UniformeFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => { fetchUniformes(); setIsModalOpen(false); }} 
        uniformeToEdit={editingUniforme} 
      />

      <ConfirmModal 
        isOpen={isConfirmModalOpen} 
        onConfirm={handleDelete} 
        onCancel={() => setIsConfirmModalOpen(false)} 
        title="Excluir Uniforme"
        message="Deseja excluir este uniforme permanentemente? Esta ação removerá o vínculo com qualquer evento futuro."
      />
    </div>
  );
};

export default UniformesPage;