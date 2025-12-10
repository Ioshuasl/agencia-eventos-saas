'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { type PromotoraInterface as BasePromotoraInterface } from '../../../types/Promotora/PromotoraInterface';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";
import { SituacaoPromotoraEnum } from '../../../enum/SituacaoPromotoraEnum';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';

import { 
  getPromotoras, 
  deletePromotora, 
  getPromotoraById,
} from '../../../api/Promotora/promotoraService';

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
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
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
    situacao: 'all'
  });

  const [debouncedFilters, setDebouncedFilters] = useState<FilterState>(filters);

  // Efeito Debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 })); 
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  // --- Busca de Dados ---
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
      };

      const response = await getPromotoras(params);
      
      let data = response.data as PromotoraCompleta[];
      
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
      const errorMessage = 'Erro ao carregar a lista de promotoras.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, pagination.page, pagination.limit]); 

  useEffect(() => {
    fetchPromotoras();
  }, [fetchPromotoras]);

  // --- Handlers ---

  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({
      search: '', cidade: '',
      estado: 'all', avaliacao: 'all', situacao: 'all'
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  // --- Lógica de Renderização das Páginas (1 ... 4 5 6 ... 10) ---
  const renderPaginationItems = () => {
    const total = pagination.totalPages;
    const current = pagination.page;
    const items = [];

    // Se tiver poucas páginas, mostra todas
    if (total <= 7) {
      for (let i = 1; i <= total; i++) {
        items.push(i);
      }
    } else {
      // Sempre mostra a primeira
      items.push(1);

      // Ellipsis inicial
      if (current > 3) {
        items.push('ellipsis-start');
      }

      // Janela ao redor da página atual
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);

      for (let i = start; i <= end; i++) {
        items.push(i);
      }

      // Ellipsis final
      if (current < total - 2) {
        items.push('ellipsis-end');
      }

      // Sempre mostra a última
      items.push(total);
    }

    return items.map((item, index) => {
      if (item === 'ellipsis-start' || item === 'ellipsis-end') {
        return (
          <PaginationItem key={`ellipsis-${index}`}>
            <PaginationEllipsis />
          </PaginationItem>
        );
      }

      return (
        <PaginationItem key={item}>
          <PaginationLink
            href="#"
            isActive={current === item}
            onClick={(e) => {
              e.preventDefault();
              handlePageChange(Number(item));
            }}
          >
            {item}
          </PaginationLink>
        </PaginationItem>
      );
    });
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
          <p className="text-sm text-gray-500 mt-1">Gerencie cadastros, status e perfis.</p>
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
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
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
                    
                    {renderPaginationItems()}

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