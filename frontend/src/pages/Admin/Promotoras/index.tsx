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

import { type PromotoraInterface } from '../../../types/Promotora/PromotoraInterface';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";
import { type PerfilPromotoraInterface } from '@/types/Promotora/PerfilPromotoraInterface';
import { SituacaoPromotoraEnum } from "@/enum/SituacaoPromotoraEnum";
import { 
  getPromotoras, 
  deletePromotora, 
  getPromotoraById,
  updatePromotora // Importante para o Quick Update
} from '../../../api/Promotora/promotoraService';
import { getPerfisPromotora } from '@/api/Promotora/PerfilPromotoraService';

// Componentes
import PromotoraList from './components/PromotoraList';
import PromotoraFormModal from './components/PromotoraFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import PromotoraFilters, { type FilterState } from './components/PromotoraFilters';

// Tipos Estendidos
type PromotoraCompleta = PromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
  perfis?: PerfilPromotoraInterface[];
  foto_url: string | null;
};

const PromotorasPage = () => {
  const [promotoras, setPromotoras] = useState<PromotoraCompleta[]>([]); 
  const [todosPerfis, setTodosPerfis] = useState<PerfilPromotoraInterface[]>([]); // Lista global de perfis para o seletor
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
    avaliacao: 'all',
    situacao: 'all',
    perfilId: 'all'
  });

  const [debouncedFilters, setDebouncedFilters] = useState<FilterState>(filters);

  // Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromotora, setEditingPromotora] = useState<PromotoraInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [promotoraToDelete, setPromotoraToDelete] = useState<PromotoraInterface | null>(null);

  // Carregar Perfis Globais (apenas uma vez)
  useEffect(() => {
    getPerfisPromotora().then(setTodosPerfis).catch(console.error);
  }, []);

  // Debounce Filtros
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  const fetchPromotoras = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedFilters.search || undefined,
        cidade: debouncedFilters.cidade || undefined,
        estado: debouncedFilters.estado !== 'all' ? debouncedFilters.estado : undefined,
        situacao: debouncedFilters.situacao !== 'all' ? debouncedFilters.situacao : undefined,
        perfilId: debouncedFilters.perfilId !== 'all' ? debouncedFilters.perfilId : undefined,
      };

      const response = await getPromotoras(params);
      let data = response.data as PromotoraCompleta[];

      // Filtragem Client-Side de Avaliação
      if (debouncedFilters.avaliacao !== 'all') {
        data = data.filter(c => {
          const avaliacoes = c.avaliacoes || [];
          const media = avaliacoes.length > 0 
            ? avaliacoes.reduce((a, b) => a + b.nota, 0) / avaliacoes.length 
            : 0;
          
          const filterNota = parseFloat(debouncedFilters.avaliacao);
          if (filterNota === 0) return avaliacoes.length === 0;
          return media >= filterNota;
        });
      }

      setPromotoras(data);
      setPagination(prev => ({
        ...prev,
        totalItems: response.meta.totalItems,
        totalPages: response.meta.totalPages
      }));

    } catch (err) {
      setError('Erro ao carregar promotoras.');
      toast.error('Erro de conexão', { description: 'Não foi possível buscar a lista de promotoras.' });
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchPromotoras();
  }, [fetchPromotoras]);

  // Handlers
  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({ 
      search: '', cidade: '', estado: 'all', 
      avaliacao: 'all', situacao: 'all', perfilId: 'all' 
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  // --- LOGICA DE QUICK UPDATE (STATUS E PERFIS) ---
  const handleQuickUpdate = async (id: number, data: { situacao?: SituacaoPromotoraEnum, perfis?: number[] }) => {
    // 1. Otimistic UI Update (Atualiza visualmente antes da API)
    setPromotoras(prev => prev.map(p => {
        if (p.id === id) {
            // Se for atualização de perfis, precisamos reconstruir o array de objetos 'perfis' para exibir na tela
            let novosPerfis = p.perfis;
            if (data.perfis) {
                novosPerfis = todosPerfis.filter(tp => data.perfis!.includes(tp.id));
            }
            return { ...p, ...data, perfis: novosPerfis };
        }
        return p;
    }));

    try {
        await updatePromotora(id, data);
        toast.success("Atualizado com sucesso!");
    } catch (error) {
        toast.error("Erro ao atualizar.");
        fetchPromotoras(); // Reverte em caso de erro
    }
  };

  // CRUD Standard
  const handleOpenCreateModal = () => { setEditingPromotora(null); setIsModalOpen(true); };
  
  const handleOpenEditModal = async (id: number) => {
    try {
        const data = await getPromotoraById(id); 
        setEditingPromotora(data);
        setIsModalOpen(true);
    } catch (error) { 
        toast.error('Erro ao abrir', { description: 'Não foi possível carregar os detalhes.' }); 
    }
  };
  
  const handleCloseModal = () => { setIsModalOpen(false); setEditingPromotora(null); };
  
  const confirmDelete = (id: number) => {
    const promotora = promotoras.find((c) => c.id === id);
    if (promotora) { setPromotoraToDelete(promotora); setIsConfirmModalOpen(true); }
  };

  const handleDeletePromotora = async () => {
    if (!promotoraToDelete) return;
    try {
      await deletePromotora(promotoraToDelete.id);
      toast.success('Promotora excluída', { description: `${promotoraToDelete.nome} foi removida com sucesso.` });
      fetchPromotoras();
    } catch (err) { 
        toast.error('Erro ao excluir', { description: 'Não foi possível remover o registro.' }); 
    } 
    finally { setIsConfirmModalOpen(false); setPromotoraToDelete(null); }
  };

  return (
    <div className="w-full min-h-full p-4 md:p-8 space-y-6">
      <title>Promotoras</title>
      
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Gestão de Promotoras</h1>
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Gerencie cadastro, perfis e fotos.</p>
        </div>
        
        <button 
          onClick={handleOpenCreateModal}
          className="shrink-0 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <PlusIcon className="w-5 h-5 sm:mr-2" />
          <span className="hidden sm:inline">Nova Promotora</span> 
          <span className="sm:hidden">Nova</span> 
        </button>
      </header>

      <PromotoraFilters 
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={resetFilters}
      />

      <main>
        {isLoading ? (
          <div className="flex justify-center items-center py-20 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
            <p className="text-gray-500">Buscando promotoras...</p>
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
            
            <PromotoraList
              promotoras={promotoras}
              todosPerfis={todosPerfis} // <--- Passando perfis para a lista
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
              onQuickUpdate={handleQuickUpdate} // <--- Passando função de update
            />

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={pagination.page === 1}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                </button>
                
                <span className="text-sm text-gray-700 font-medium px-4">
                  Página {pagination.page} de {pagination.totalPages}
                </span>

                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(pagination.totalPages)}
                  disabled={pagination.page === pagination.totalPages}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronsRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <PromotoraFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => { handleCloseModal(); fetchPromotoras(); }}
        promotoraToEdit={editingPromotora}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        title="Excluir Promotora"
        message="Tem certeza que deseja excluir esta promotora? Esta ação não pode ser desfeita e removerá todas as fotos associadas."
        onConfirm={handleDeletePromotora}
        onCancel={() => { setIsConfirmModalOpen(false); setPromotoraToDelete(null); }}
      />
    </div>
  );
};

export default PromotorasPage;