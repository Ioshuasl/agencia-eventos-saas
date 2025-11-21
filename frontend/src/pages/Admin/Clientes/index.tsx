'use client';

import { useState, useEffect, useMemo } from 'react'; // <-- Adicionado useMemo
import { toast } from 'react-toastify';
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { getClientes, deleteCliente, getClienteById } from '../../../api/Cliente/ClienteService';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";

// Componentes
import ClienteList from './components/ClienteList';
import ClienteFormModal from './components/ClienteFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import ClienteFilters from './components/ClienteFilters'; // <-- Importa os filtros

// Define a interface completa que a página 'getClientes' retorna
// (Assumindo que getClientes() retorna o endereço e avaliações)
type ClienteCompleto = ClienteInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
};

const ClientesPage = () => {
  // --- Estados ---
  const [clientes, setClientes] = useState<ClienteCompleto[]>([]); // Lista mestre
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de criação/edição
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<ClienteCompleto | null>(null);

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [clienteToDelete, setClienteToDelete] = useState<ClienteCompleto | null>(null);

  // --- NOVO ESTADO DE FILTROS ---
  const [filters, setFilters] = useState({
    nome: '',
    cnpj: '',
    cidade: '',
    estado: 'all',
    avaliacao: 'all',
  });

  // --- NOVAS FUNÇÕES DE FILTRO ---
  const handleFilterChange = (filterName: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({
      nome: '',
      cnpj: '',
      cidade: '',
      estado: 'all',
      avaliacao: 'all',
    });
  };

  // --- Funções ---
  const fetchClientes = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getClientes() as ClienteCompleto[];
      setClientes(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de clientes.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClientes();
  }, []);

  // --- NOVA LÓGICA DE FILTRAGEM ---
  const filteredClientes = useMemo(() => {
    return clientes.filter(c => {
      // Calcula a média de notas
      const avaliacoes = c.avaliacoes || [];
      let mediaNotas: number | null = null;
      if (avaliacoes.length > 0) {
        mediaNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0) / avaliacoes.length;
      }

      // Checa filtros
      if (filters.nome && !c.nome_fantasia.toLowerCase().includes(filters.nome.toLowerCase())) {
        return false;
      }
      if (filters.cnpj && !c.cnpj.replace(/\D/g, '').includes(filters.cnpj.replace(/\D/g, ''))) {
        return false;
      }
      if (filters.cidade && c.endereco && !c.endereco.cidade.toLowerCase().includes(filters.cidade.toLowerCase())) {
        return false;
      }
      if (filters.estado !== 'all' && c.endereco && c.endereco.estado !== filters.estado) {
        return false;
      }
      
      // Lógica do filtro de avaliação
      if (filters.avaliacao !== 'all') {
        const filterNota = parseFloat(filters.avaliacao);
        if (filterNota === 0) { // "Não avaliados"
          if (mediaNotas !== null) return false;
        } else if (filterNota === 5) { // "5 estrelas"
           if (mediaNotas === null || mediaNotas < 5) return false;
        } else { // "X estrelas ou mais"
          if (mediaNotas === null || mediaNotas < filterNota) return false;
        }
      }
      
      return true; // Passou em todos os filtros
    });
  }, [clientes, filters]);

  // Abrir modal de criação
  const handleOpenCreateModal = () => {
    setEditingCliente(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição
  const handleOpenEditModal = async (id: number) => {
    setIsLoading(true); // Opcional: mostrar loading no modal ou na tela
    try {
        // 1. CHAMA O SERVIÇO DE API com getClienteById
        const data = await getClienteById(id) as ClienteCompleto; 
        
        // 2. Define os dados e abre o modal
        setEditingCliente(data);
        setIsModalOpen(true);
    } catch (error) {
        toast.error('Erro ao carregar os detalhes do cliente.');
    } finally {
        setIsLoading(false);
    }
};

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCliente(null);
  };

  // Abrir modal de confirmação
  const confirmDelete = (id: number) => {
    const cliente = clientes.find((c) => c.id === id);
    if (!cliente) return;
    setClienteToDelete(cliente);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão
  const handleDeleteCliente = async () => {
    if (!clienteToDelete) return;
    try {
      await deleteCliente(clienteToDelete.id);
      setClientes((prev) =>
        prev.filter((cliente) => cliente.id !== clienteToDelete.id)
      );
      toast.success('Cliente excluído com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o cliente.');
    } finally {
      setIsConfirmModalOpen(false);
      setClienteToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setClienteToDelete(null);
  };

  const handleSuccess = () => {
    fetchClientes();
    // Fecha o modal de formulário
    handleCloseModal();
  };

  // --- JSX ---
  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <title>Clientes</title>
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Clientes</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Novo Cliente</Button>
      </header>

      <main>
        {/* --- ADICIONA O COMPONENTE DE FILTROS --- */}
        <ClienteFilters 
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={resetFilters}
        />

        {isLoading && <p className="text-center text-gray-500">Carregando clientes...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        
        {!isLoading && !error && (
          <>
            {/* Adiciona contagem de resultados */}
            <p className="text-sm text-gray-600 mb-4">
              Exibindo {filteredClientes.length} de {clientes.length} clientes.
            </p>
            {/* Passa a lista filtrada */}
            <ClienteList
              clientes={filteredClientes}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />
          </>
        )}
      </main>

      {/* Modal de criação/edição */}
      <ClienteFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        clienteToEdit={editingCliente}
      />

      {/* Modal de confirmação de exclusão */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteCliente}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default ClientesPage;