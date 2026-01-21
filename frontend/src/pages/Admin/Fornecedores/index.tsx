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

import { type FornecedorInterface } from '../../../types/Fornecedor/FornecedorInterface';
import { getFornecedores, deleteFornecedor, getFornecedorById } from '../../../api/Fornecedor/FornecedorService';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";
import { type CategoriaFornecedor } from "@/api/Fornecedor/CategoriaService";

// Componentes
import FornecedorList from './components/FornecedorList';
import FornecedorFormModal from './components/FornecedorFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import FornecedorFilters, { type FilterState } from './components/FornecedorFilters';

// Tipo Extendido CORRIGIDO: Incluindo categoria
type FornecedorCompleto = FornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: { cidade: string; estado: string; };
  categoria?: CategoriaFornecedor;
};

const FornecedoresPage = () => {
  const [fornecedores, setFornecedores] = useState<FornecedorCompleto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Paginação
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1
  });

  // Filtros
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    cidade: '',
    estado: 'all',
    categoria_id: 'all',
    avaliacao: 'all',
  });
  const [debouncedFilters, setDebouncedFilters] = useState<FilterState>(filters);

  // Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<FornecedorCompleto | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorCompleto | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  const fetchFornecedores = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedFilters.search || undefined,
        cidade: debouncedFilters.cidade || undefined,
        estado: debouncedFilters.estado !== 'all' ? debouncedFilters.estado : undefined,
        categoria_id: debouncedFilters.categoria_id !== 'all' ? debouncedFilters.categoria_id : undefined,
      };

      const response = await getFornecedores(params);
      let data = response.data as FornecedorCompleto[];

      if (debouncedFilters.avaliacao !== 'all') {
        data = data.filter(f => {
          const avaliacoes = f.avaliacoes || [];
          const media = avaliacoes.length > 0 
            ? avaliacoes.reduce((a, b) => a + b.nota, 0) / avaliacoes.length 
            : 0;
          const filterNota = parseFloat(debouncedFilters.avaliacao);
          if (filterNota === 0) return avaliacoes.length === 0;
          return media >= filterNota;
        });
      }

      setFornecedores(data);
      setPagination(prev => ({
        ...prev,
        totalItems: response.meta.totalItems,
        totalPages: response.meta.totalPages
      }));

    } catch (err) {
      setError('Erro ao carregar fornecedores.');
      toast.error('Erro de conexão', { description: 'Não foi possível buscar a lista.' });
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, pagination.page, pagination.limit]);

  useEffect(() => { fetchFornecedores(); }, [fetchFornecedores]);

  // Handlers
  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({ search: '', cidade: '', estado: 'all', categoria_id: 'all', avaliacao: 'all' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  // CRUD
  const handleOpenCreateModal = () => { setEditingFornecedor(null); setIsModalOpen(true); };
  
  const handleOpenEditModal = async (id: number) => {
    try {
        const data = await getFornecedorById(id) as FornecedorCompleto; 
        setEditingFornecedor(data);
        setIsModalOpen(true);
    } catch { toast.error('Erro ao abrir', { description: 'Não foi possível carregar detalhes.' }); }
  };

  const handleCloseModal = () => { setIsModalOpen(false); setEditingFornecedor(null); };
  
  const confirmDelete = (id: number) => {
    const fornecedor = fornecedores.find((f) => f.id === id);
    if (fornecedor) { setFornecedorToDelete(fornecedor); setIsConfirmModalOpen(true); }
  };

  const handleDeleteFornecedor = async () => {
    if (!fornecedorToDelete) return;
    try {
      await deleteFornecedor(fornecedorToDelete.id);
      toast.success('Fornecedor excluído');
      fetchFornecedores();
    } catch { toast.error('Erro ao excluir'); } 
    finally { setIsConfirmModalOpen(false); setFornecedorToDelete(null); }
  };

  return (
    <div className="w-full min-h-full p-4 md:p-8 space-y-6">
      <title>Fornecedores</title>
      
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Gestão de Fornecedores</h1>
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Gerencie parceiros, categorias e avaliações.</p>
        </div>
        
        <button 
          onClick={handleOpenCreateModal}
          className="shrink-0 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <PlusIcon className="w-5 h-5 sm:mr-2" />
          <span className="hidden sm:inline">Novo Fornecedor</span> 
          <span className="sm:hidden">Novo</span> 
        </button>
      </header>

      <FornecedorFilters 
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={resetFilters}
      />

      <main>
        {isLoading ? (
          <div className="flex justify-center items-center py-20 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
            <p className="text-gray-500">Buscando dados...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-center">{error}</div>
        ) : (
          <>
            <div className="flex justify-between items-end mb-4 px-1">
               <p className="text-sm text-gray-600">
                Total de registros: <strong>{pagination.totalItems}</strong>
               </p>
            </div>
            
            <FornecedorList
              fornecedores={fornecedores}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button onClick={() => handlePageChange(1)} disabled={pagination.page === 1} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronsLeft size={16} /></button>
                <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
                <span className="text-sm text-gray-700 font-medium px-4">Página {pagination.page} de {pagination.totalPages}</span>
                <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.totalPages} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
                <button onClick={() => handlePageChange(pagination.totalPages)} disabled={pagination.page === pagination.totalPages} className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronsRight size={16} /></button>
              </div>
            )}
          </>
        )}
      </main>

      <FornecedorFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => { handleCloseModal(); fetchFornecedores(); }}
        fornecedorToEdit={editingFornecedor}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        title="Excluir Fornecedor"
        message="Tem certeza que deseja excluir este fornecedor? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteFornecedor}
        onCancel={() => { setIsConfirmModalOpen(false); setFornecedorToDelete(null); }}
      />
    </div>
  );
};

export default FornecedoresPage;