'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
// TODO: Ajuste os caminhos de importação
import { type FornecedorInterface } from '../../../types/Fornecedor/FornecedorInterface';
import { getFornecedores, deleteFornecedor } from '../../../api/Fornecedor/FornecedorService';

// Componentes
// TODO: Ajuste os caminhos de importação
import FornecedorList from './components/FornecedorList';
import FornecedorFormModal from './components/FornecedorFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const FornecedoresPage = () => {
  // --- Estados ---
  const [fornecedores, setFornecedores] = useState<FornecedorInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de criação/edição
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<FornecedorInterface | null>(null);

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorInterface | null>(null);

  // --- Funções ---
  const fetchFornecedores = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getFornecedores(); //
      setFornecedores(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de fornecedores.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFornecedores();
  }, []);

  // Abrir modal de criação
  const handleOpenCreateModal = () => {
    setEditingFornecedor(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição
  const handleOpenEditModal = (fornecedor: FornecedorInterface) => { //
    setEditingFornecedor(fornecedor);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingFornecedor(null);
  };

  // Abrir modal de confirmação
  const confirmDelete = (id: number) => {
    const fornecedor = fornecedores.find((c) => c.id === id);
    if (!fornecedor) return;
    setFornecedorToDelete(fornecedor);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão
  const handleDeleteFornecedor = async () => {
    if (!fornecedorToDelete) return;

    try {
      await deleteFornecedor(fornecedorToDelete.id); //
      setFornecedores((prev) =>
        prev.filter((fornecedor) => fornecedor.id !== fornecedorToDelete.id)
      );
      toast.success('Fornecedor excluído(a) com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o(a) fornecedor.');
    } finally {
      setIsConfirmModalOpen(false);
      setFornecedorToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setFornecedorToDelete(null);
  };

  // Callback de sucesso para o modal de formulário
  const handleSuccess = () => {
    fetchFornecedores(); // Recarrega a lista
    handleCloseModal(); // Fecha o modal de formulário
  };

  // --- JSX ---
  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Fornecedores</h1>
        <Button onClick={handleOpenCreateModal}>Novo(a) Fornecedor</Button>
      </header>

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando fornecedores...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <FornecedorList
            fornecedores={fornecedores}
            onEdit={handleOpenEditModal}
            onDelete={confirmDelete}
          />
        )}
      </main>

      {/* Modal de criação/edição */}
      <FornecedorFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        fornecedorToEdit={editingFornecedor} // <-- CORRIGIDO
      />

      {/* Modal de confirmação de exclusão */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteFornecedor}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default FornecedoresPage;