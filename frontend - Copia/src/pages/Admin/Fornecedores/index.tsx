'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { type FornecedorInterface } from '../../../types/Fornecedor/FornecedorInterface';
import { getFornecedores, deleteFornecedor } from '../../../api/Fornecedor/FornecedorService';
import FornecedorList from './components/FornecedorList';
import FornecedorFormModal from './components/FornecedorFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const FornecedoresPage = () => {
  const [fornecedores, setFornecedores] = useState<FornecedorInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<FornecedorInterface | null>(null);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorInterface | null>(null);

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

  const handleSuccess = () => {
    fetchFornecedores(); 
    handleCloseModal();
  };

  return (
    <div className="container mx-auto p-4">
      <title>Fornecedores</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Fornecedores</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Novo(a) Fornecedor</Button>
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
        fornecedorToEdit={editingFornecedor} 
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