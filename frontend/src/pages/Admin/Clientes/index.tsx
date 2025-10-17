import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { getClientes, deleteCliente } from '../../../api/Cliente/ClienteService';

// Importa os componentes que criamos
import ClienteList from './components/ClienteList';
import ClienteFormModal from './components/ClienteFormModal';
import { Button } from '../../../components/ui/Button';

const ClientesPage = () => {
  // --- Estados do Componente ---
  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados para controlar o modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<ClienteInterface | null>(null);

  // --- Funções de Busca de Dados ---
  const fetchClientes = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getClientes();
      setClientes(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de clientes.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // useEffect para buscar os dados quando a página carrega
  useEffect(() => {
    fetchClientes();
  }, []);

  // --- Funções de Manipulação do Modal ---
  const handleOpenCreateModal = () => {
    setEditingCliente(null); // Garante que estamos em modo de criação
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cliente: ClienteInterface) => {
    setEditingCliente(cliente); // Passa os dados do cliente para o modal
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCliente(null); // Limpa o estado de edição ao fechar
  };

  // --- Funções de Ação (CRUD) ---
  const handleDeleteCliente = async (id: number) => {
    // Adiciona uma confirmação antes de deletar
    if (window.confirm('Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita.')) {
      try {
        await deleteCliente(id);
        toast.success('Cliente excluído com sucesso!');
        fetchClientes(); // Atualiza a lista após a exclusão
      } catch (err) {
        const errorMessage = 'Erro ao excluir o cliente.';
        setError(errorMessage);
        toast.error(errorMessage);
      }
    }
  };

  // Função que será chamada pelo modal após uma operação bem-sucedida
  const handleSuccess = () => {
    fetchClientes(); // Simplesmente recarrega a lista de clientes
  };

  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">
          Gestão de Clientes
        </h1>
        <Button onClick={handleOpenCreateModal}>
          Novo Cliente
        </Button>
      </header>

      {/* Renderização Condicional do Conteúdo */}
      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando clientes...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <ClienteList 
            clientes={clientes} 
            onEdit={handleOpenEditModal} 
            onDelete={handleDeleteCliente} 
          />
        )}
      </main>

      {/* O Modal de Formulário */}
      <ClienteFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        clienteToEdit={editingCliente}
      />
    </div>
  );
};

export default ClientesPage;