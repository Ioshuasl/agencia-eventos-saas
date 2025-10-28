'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { type PromotoraInterface } from '../../../types/Promotora/PromotoraInterface';
import { getPromotoras, deletePromotora } from '../../../api/Promotora/promotoraService';
import PromotoraList from './components/PromotoraList';
import PromotoraFormModal from './components/PromotoraFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const PromotorasPage = () => {
  const [promotoras, setPromotoras] = useState<PromotoraInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromotora, setEditingPromotora] = useState<PromotoraInterface | null>(null);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [promotoraToDelete, setPromotoraToDelete] = useState<PromotoraInterface | null>(null);

  const fetchPromotoras = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getPromotoras(); //
      setPromotoras(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de promotoras.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPromotoras();
  }, []);

  // Abrir modal de criação
  const handleOpenCreateModal = () => {
    setEditingPromotora(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição
  const handleOpenEditModal = (promotora: PromotoraInterface) => { //
    setEditingPromotora(promotora);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPromotora(null);
  };

  // Abrir modal de confirmação
  const confirmDelete = (id: number) => {
    const promotora = promotoras.find((c) => c.id === id);
    if (!promotora) return;
    setPromotoraToDelete(promotora);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão
  const handleDeletePromotora = async () => {
    if (!promotoraToDelete) return;

    try {
      await deletePromotora(promotoraToDelete.id); //
      setPromotoras((prev) =>
        prev.filter((promotora) => promotora.id !== promotoraToDelete.id)
      );
      toast.success('Promotora excluída(a) com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o(a) promotora.');
    } finally {
      setIsConfirmModalOpen(false);
      setPromotoraToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setPromotoraToDelete(null);
  };

  const handleSuccess = () => {
    fetchPromotoras();
    handleCloseModal();
  };

  return (
    <div className="container mx-auto p-4">
      <title>Promotoras</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Promotoras</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Nova Promotora</Button>
      </header>

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando promotoras...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <PromotoraList
            promotoras={promotoras}
            onEdit={handleOpenEditModal}
            onDelete={confirmDelete}
          />
        )}
      </main>

      {/* Modal de criação/edição */}
      <PromotoraFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        promotoraToEdit={editingPromotora}
      />

      {/* Modal de confirmação de exclusão */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita."
        onConfirm={handleDeletePromotora}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default PromotorasPage;