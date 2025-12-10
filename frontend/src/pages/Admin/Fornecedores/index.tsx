'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { type FornecedorInterface } from '../../../types/Fornecedor/FornecedorInterface';
import { getFornecedores, deleteFornecedor, getFornecedorById } from '../../../api/Fornecedor/FornecedorService';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";

// Componentes
import FornecedorList from './components/FornecedorList';
import FornecedorFormModal from './components/FornecedorFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import FornecedorFilters, { type FilterState } from './components/FornecedorFilters';
import { Loader2 } from 'lucide-react';

// Paginação Shadcn
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type FornecedorCompleto = FornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
};

const FornecedoresPage = () => {
  // Dados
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
    avaliacao: 'all',
  });

  const [debouncedFilters, setDebouncedFilters] = useState<FilterState>(filters);

  // Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<FornecedorCompleto | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorCompleto | null>(null);

  // Debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 })); // Reset pág 1
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  // Busca de Dados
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
      };

      const response = await getFornecedores(params);
      
      let data = response.data as FornecedorCompleto[];

      // Filtro de Avaliação (Client-Side)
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
      toast.error('Erro ao buscar dados.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchFornecedores();
  }, [fetchFornecedores]);

  // Handlers
  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({ search: '', cidade: '', estado: 'all', avaliacao: 'all' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  const renderPaginationItems = () => {
    const total = pagination.totalPages;
    const current = pagination.page;
    const items = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) items.push(i);
    } else {
      items.push(1);
      if (current > 3) items.push('ellipsis-start');
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);
      for (let i = start; i <= end; i++) items.push(i);
      if (current < total - 2) items.push('ellipsis-end');
      items.push(total);
    }

    return items.map((item, index) => {
      if (item === 'ellipsis-start' || item === 'ellipsis-end') {
        return <PaginationItem key={`ell-${index}`}><PaginationEllipsis /></PaginationItem>;
      }
      return (
        <PaginationItem key={item}>
          <PaginationLink href="#" isActive={current === item} onClick={(e) => { e.preventDefault(); handlePageChange(Number(item)); }}>
            {item}
          </PaginationLink>
        </PaginationItem>
      );
    });
  };

  // CRUD Handlers
  const handleOpenCreateModal = () => { setEditingFornecedor(null); setIsModalOpen(true); };
  const handleOpenEditModal = async (id: number) => {
    try {
        const data = await getFornecedorById(id) as FornecedorCompleto; 
        setEditingFornecedor(data);
        setIsModalOpen(true);
    } catch (error) { toast.error('Erro ao carregar detalhes.'); }
  };
  const handleCloseModal = () => { setIsModalOpen(false); setEditingFornecedor(null); };
  
  const confirmDelete = (id: number) => {
    const f = fornecedores.find((c) => c.id === id);
    if (f) { setFornecedorToDelete(f); setIsConfirmModalOpen(true); }
  };

  const handleDeleteFornecedor = async () => {
    if (!fornecedorToDelete) return;
    try {
      await deleteFornecedor(fornecedorToDelete.id);
      toast.success('Fornecedor excluído!');
      fetchFornecedores();
    } catch (err) { toast.error('Erro ao excluir.'); } 
    finally { setIsConfirmModalOpen(false); setFornecedorToDelete(null); }
  };

  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Fornecedores</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Novo Fornecedor</Button>
      </header>

      <main>
        <FornecedorFilters 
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
            
            <FornecedorList
              fornecedores={fornecedores}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />

            {pagination.totalPages > 1 && (
              <div className="mt-8">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious 
                        href="#" 
                        onClick={(e) => { e.preventDefault(); handlePageChange(pagination.page - 1); }}
                        className={pagination.page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      />
                    </PaginationItem>
                    {renderPaginationItems()}
                    <PaginationItem>
                      <PaginationNext 
                        href="#" 
                        onClick={(e) => { e.preventDefault(); handlePageChange(pagination.page + 1); }}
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

      <FornecedorFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => { handleCloseModal(); fetchFornecedores(); }}
        fornecedorToEdit={editingFornecedor}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir? Esta ação é irreversível."
        onConfirm={handleDeleteFornecedor}
        onCancel={() => { setIsConfirmModalOpen(false); setFornecedorToDelete(null); }}
      />
    </div>
  );
};

export default FornecedoresPage;