'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { getClientes, deleteCliente } from '../../../api/Cliente/ClienteService';

// Componentes
import ClienteList from './components/ClienteList';
import ClienteFormModal from './components/ClienteFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const ClientesPage = () => {
  // --- Estados ---
  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de criação/edição
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<ClienteInterface | null>(null);

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [clienteToDelete, setClienteToDelete] = useState<ClienteInterface | null>(null);

  // --- Funções ---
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

  useEffect(() => {
    fetchClientes();
  }, []);

  // Abrir modal de criação
  const handleOpenCreateModal = () => {
    setEditingCliente(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição
  const handleOpenEditModal = (cliente: ClienteInterface) => {
    setEditingCliente(cliente);
    setIsModalOpen(true);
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
        {isLoading && <p className="text-center text-gray-500">Carregando clientes...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <ClienteList
            clientes={clientes}
            onEdit={handleOpenEditModal}
            onDelete={confirmDelete}
          />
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
