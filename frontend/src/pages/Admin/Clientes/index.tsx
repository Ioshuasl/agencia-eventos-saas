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
import ClienteFilters, { type FilterState } from './components/ClienteFilters';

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
    search: '',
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

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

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
      toast.error('Erro de conexão', { description: 'Não foi possível buscar a lista de clientes.' });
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

  // CRUD
  const handleOpenCreateModal = () => { setEditingCliente(null); setIsModalOpen(true); };
  const handleOpenEditModal = async (id: number) => {
    try {
        const data = await getClienteById(id) as ClienteCompleto; 
        setEditingCliente(data);
        setIsModalOpen(true);
    } catch (error) { 
        toast.error('Erro ao abrir', { description: 'Não foi possível carregar os detalhes do cliente.' }); 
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
      toast.success('Cliente excluído', { description: `O cliente ${clienteToDelete.nome_fantasia} foi removido.` });
      fetchClientes();
    } catch (err) { 
        toast.error('Erro ao excluir', { description: 'Não foi possível remover o registro.' }); 
    } 
    finally { setIsConfirmModalOpen(false); setClienteToDelete(null); }
  };

  return (
    // ALTERAÇÃO AQUI: w-full e removido max-w-7xl
    <div className="w-full min-h-full p-4 md:p-8 space-y-6">
      <title>Clientes</title>
      
      {/* HEADER RESPONSIVO */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Gestão de Clientes</h1>
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Gerencie parceiros e contratantes</p>
        </div>
        
        <button 
          onClick={handleOpenCreateModal}
          className="shrink-0 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <PlusIcon className="w-5 h-5 sm:mr-2" />
          <span className="hidden sm:inline">Novo Cliente</span> 
          <span className="sm:hidden">Novo</span> 
        </button>
      </header>

      {/* FILTROS */}
      <ClienteFilters 
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={resetFilters}
      />

      {/* CONTEÚDO PRINCIPAL */}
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
            
            <ClienteList
              clientes={clientes}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />

            {/* PAGINAÇÃO NATIVA */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={pagination.page === 1}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Primeira Página"
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Anterior"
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
                  title="Próxima"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={() => handlePageChange(pagination.totalPages)}
                  disabled={pagination.page === pagination.totalPages}
                  className="p-2 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Última Página"
                >
                  <ChevronsRight size={16} />
                </button>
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
        title="Excluir Cliente"
        message="Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteCliente}
        onCancel={() => { setIsConfirmModalOpen(false); setClienteToDelete(null); }}
      />
    </div>
  );
};

export default ClientesPage;