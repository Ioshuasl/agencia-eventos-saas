'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Troca do react-toastify pelo sonner
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { 
  getClientes, 
  deleteCliente, 
  getClienteById 
} from '../../../api/Cliente/ClienteService';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";

// Componentes
import ClienteList from './components/ClienteList';
import ClienteFormModal from './components/ClienteFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import ClienteFilters, { type FilterState } from './components/ClienteFilters';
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

type ClienteCompleto = ClienteInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
};

const ClientesPage = () => {
  const [clientes, setClientes] = useState<ClienteCompleto[]>([]); 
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
    search: '', // Busca Unificada
    cidade: '',
    estado: 'all',
    avaliacao: 'all',
  });

  const [debouncedFilters, setDebouncedFilters] = useState<FilterState>(filters);

  // Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<ClienteCompleto | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [clienteToDelete, setClienteToDelete] = useState<ClienteCompleto | null>(null);

  // Debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 })); // Reseta para pág 1 ao filtrar
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  // Busca de Dados
  const fetchClientes = useCallback(async () => {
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

      const response = await getClientes(params);
      
      let data = response.data as ClienteCompleto[];

      // Filtro de Avaliação (Client-Side na página atual)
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

      setClientes(data);
      setPagination(prev => ({
        ...prev,
        totalItems: response.meta.totalItems,
        totalPages: response.meta.totalPages
      }));

    } catch (err) {
      setError('Erro ao carregar clientes.');
      // 👇 [MUDANÇA] Toast do Sonner
      toast.error('Erro de conexão', {
        description: 'Não foi possível buscar a lista de clientes.'
      });
    } finally {
      setIsLoading(false);
    }
  }, [debouncedFilters, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchClientes();
  }, [fetchClientes]);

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
  const handleOpenCreateModal = () => { setEditingCliente(null); setIsModalOpen(true); };
  const handleOpenEditModal = async (id: number) => {
    try {
        const data = await getClienteById(id) as ClienteCompleto; 
        setEditingCliente(data);
        setIsModalOpen(true);
    } catch (error) { 
        // 👇 [MUDANÇA] Toast do Sonner
        toast.error('Erro ao abrir', {
            description: 'Não foi possível carregar os detalhes do cliente.'
        }); 
    }
  };
  const handleCloseModal = () => { setIsModalOpen(false); setEditingCliente(null); };
  
  const confirmDelete = (id: number) => {
    const cliente = clientes.find((c) => c.id === id);
    if (cliente) { setClienteToDelete(cliente); setIsConfirmModalOpen(true); }
  };

  const handleDeleteCliente = async () => {
    if (!clienteToDelete) return;
    try {
      await deleteCliente(clienteToDelete.id);
      
      // 👇 [MUDANÇA] Toast do Sonner
      toast.success('Cliente excluído', {
        description: `O cliente ${clienteToDelete.nome_fantasia} foi removido.`
      });
      
      fetchClientes();
    } catch (err) { 
        // 👇 [MUDANÇA] Toast do Sonner
        toast.error('Erro ao excluir', {
            description: 'Não foi possível remover o registro. Tente novamente.'
        }); 
    } 
    finally { setIsConfirmModalOpen(false); setClienteToDelete(null); }
  };

  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Gestão de Clientes</h1>
          <p className="text-sm text-gray-500 mt-1">Gerencie parceiros e contratantes.</p>
        </div>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Novo Cliente</Button>
      </header>

      <main>
        <ClienteFilters 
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
            
            <ClienteList
              clientes={clientes}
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

      <ClienteFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={() => { handleCloseModal(); fetchClientes(); }}
        clienteToEdit={editingCliente}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteCliente}
        onCancel={() => { setIsConfirmModalOpen(false); setClienteToDelete(null); }}
      />
    </div>
  );
};

export default ClientesPage;