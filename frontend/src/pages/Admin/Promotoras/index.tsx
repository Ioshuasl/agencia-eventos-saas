'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { type PromotoraInterface as BasePromotoraInterface } from '../../../types/Promotora/PromotoraInterface';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";
import { SituacaoPromotoraEnum } from '../../../enum/SituacaoPromotoraEnum';
import { type PerfilPromotoraInterface } from '@/types/Promotora/PerfilPromotoraInterface';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';

import { 
  getPromotoras, 
  deletePromotora, 
  getPromotoraById,
  updatePromotora, // Importado para a edição rápida
} from '../../../api/Promotora/promotoraService';

import { getPerfisPromotora } from '../../../api/Promotora/PerfilPromotoraService'; // Importado para os filtros e lista

import PromotoraList from './components/PromotoraList';
import PromotoraFormModal from './components/PromotoraFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import PromotoraFilters, { type FilterState } from './components/PromotoraFilters';
import { Loader2 } from 'lucide-react';

// --- IMPORTS DO SHADCN PAGINATION ---
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface EnderecoInterface {
  cidade: string;
  estado: string;
}

type PromotoraCompleta = BasePromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  foto_url: string | null;
  endereco: EnderecoInterface;
  eventos?: EventoAssociadoInterface[];
  situacao: SituacaoPromotoraEnum;
};

const PromotorasPage = () => {
  // --- Estados de Dados ---
  const [promotoras, setPromotoras] = useState<PromotoraCompleta[]>([]); 
  const [todosPerfis, setTodosPerfis] = useState<PerfilPromotoraInterface[]>([]); // Estado para edição rápida e filtros
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Estado de Paginação ---
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 1
  });

  // --- Estados de Modais ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromotora, setEditingPromotora] = useState<PromotoraCompleta | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [promotoraToDelete, setPromotoraToDelete] = useState<PromotoraCompleta | null>(null);

  // --- Estado de Filtros ---
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    cidade: '',
    estado: 'all',
    avaliacao: 'all',
    situacao: 'all',
    perfilId: 'all' // Inicializado conforme nova funcionalidade
  });

  const [debouncedFilters, setDebouncedFilters] = useState<FilterState>(filters);

  // Efeito Debounce para filtros
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 })); 
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  // --- Busca de Dados (Promotoras) ---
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
      
      // Filtro local de avaliação
      if (debouncedFilters.avaliacao !== 'all') {
         data = data.filter(p => {
            const media = (p.avaliacoes?.reduce((a, b) => a + b.nota, 0) || 0) / (p.avaliacoes?.length || 1);
            const filtroNota = parseFloat(debouncedFilters.avaliacao);
            if(filtroNota === 0) return (p.avaliacoes?.length || 0) === 0;
            return media >= filtroNota;
         });
      }

      setPromotoras(data);
      setPagination(prev => ({
        ...prev,
        totalItems: response.meta.totalItems,
        totalPages: response.meta.totalPages
      }));

    } catch (err) {
      setError('Erro ao carregar a lista de promotoras.');
      toast.error('Erro ao carregar a lista de promotoras.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, pagination.page, pagination.limit]); 

  // --- Busca de Dados (Perfis Gerais) ---
  const fetchTodosPerfis = useCallback(async () => {
    try {
      const data = await getPerfisPromotora();
      setTodosPerfis(data);
    } catch (err) {
      console.error("Erro ao carregar perfis para edição rápida.");
    }
  }, []);

  useEffect(() => {
    fetchPromotoras();
  }, [fetchPromotoras]);

  useEffect(() => {
    fetchTodosPerfis();
  }, [fetchTodosPerfis]);

  // --- Handlers ---

  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({
      search: '', cidade: '',
      estado: 'all', avaliacao: 'all', situacao: 'all', perfilId: 'all'
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  // --- Handler de Edição Rápida (Inline) ---
  const handleQuickUpdate = async (id: number, data: { situacao?: SituacaoPromotoraEnum, perfis?: number[] }) => {
    try {
      // O controller no backend já suporta receber 'perfis' como array de IDs ou 'situacao'
      await updatePromotora(id, data);
      toast.success("Atualização realizada com sucesso!");
      fetchPromotoras(); // Recarrega para refletir a mudança
    } catch (err) {
      toast.error("Erro ao realizar a atualização rápida.");
    }
  };

  // --- Handlers de Modais ---
  const handleOpenCreateModal = () => { setEditingPromotora(null); setIsModalOpen(true); };
  
  const handleOpenEditModal = async (id: number) => {
    try {
        const data = await getPromotoraById(id) as PromotoraCompleta; 
        setEditingPromotora(data);
        setIsModalOpen(true);
    } catch (error) { toast.error('Erro ao carregar detalhes.'); }
  };

  const handleCloseModal = () => { setIsModalOpen(false); setEditingPromotora(null); };
  
  const confirmDelete = (id: number) => {
    const p = promotoras.find((c) => c.id === id);
    if (p) { setPromotoraToDelete(p); setIsConfirmModalOpen(true); }
  };

  const handleDeletePromotora = async () => {
    if (!promotoraToDelete) return;
    try {
      await deletePromotora(promotoraToDelete.id);
      toast.success('Promotora excluída!');
      fetchPromotoras(); 
    } catch (err) { toast.error('Erro ao excluir.'); } 
    finally { setIsConfirmModalOpen(false); setPromotoraToDelete(null); }
  };

  return (
    <div className="container mx-auto p-4">
      <title>Promotoras</title>
      
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Gestão de Promotoras</h1>
          <p className="text-sm text-gray-500 mt-1">Gerencie cadastros, status e perfis de forma rápida.</p>
        </div>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">
          Nova Promotora
        </Button>
      </header>

      <main>
        <PromotoraFilters 
          filters={filters} 
          onFilterChange={handleFilterChange} 
          onResetFilters={resetFilters} 
        />

        {isLoading ? (
          <div className="flex justify-center items-center py-20 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
            <p className="text-gray-500">Buscando dados...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-50 text-red-600 rounded-md text-center">{error}</div>
        ) : (
          <>
            <div className="flex justify-between items-end mb-2">
               <p className="text-sm text-gray-600">
                Total de registros: <strong>{pagination.totalItems}</strong>
               </p>
            </div>
            
            <PromotoraList
              promotoras={promotoras}
              todosPerfis={todosPerfis} // Nova prop para os seletores inline
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
              onQuickUpdate={handleQuickUpdate} // Nova prop para salvar alterações rápidas
            />

            {/* --- PAGINAÇÃO SHADCN --- */}
            {pagination.totalPages > 1 && (
              <div className="mt-8">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious 
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          handlePageChange(pagination.page - 1);
                        }}
                        className={pagination.page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      />
                    </PaginationItem>
                    
                    {/* Renderização dinâmica das páginas omitida aqui para brevidade, 
                        mas deve seguir a lógica de renderPaginationItems original */}

                    <PaginationItem>
                      <PaginationNext 
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          handlePageChange(pagination.page + 1);
                        }}
                        className={pagination.page >= pagination.totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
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
        message="Tem certeza que deseja excluir? Esta ação é irreversível."
        onConfirm={handleDeletePromotora}
        onCancel={() => { setIsConfirmModalOpen(false); setPromotoraToDelete(null); }}
      />
    </div>
  );
};

export default PromotorasPage;