'use client'; // (Se estiver usando App Router)

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import { getSequencias, deleteSequencia } from '@/api/Sequencia/SequenciaService';

// Componentes (seguindo o padrão do ClientePage)
import SequenciaFormModal from './components/SequenciaFormModal';
import SequenciaList from './components/SequenciaList';
import ConfirmModal from '@/components/ui/ConfirmModal'; // <-- Importa o modal de confirmação
import { Button } from '@/components/ui/Button';

const SequenciaPage = () => {
  // --- Estados ---
  const [sequencias, setSequencias] = useState<SequenciaInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null); // <-- Adicionado estado de erro

  // Modal de criação/edição (padrão ClientePage)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sequenciaToEdit, setSequenciaToEdit] = useState<SequenciaInterface | null>(null);

  // Modal de confirmação (padrão ClientePage)
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [sequenciaToDelete, setSequenciaToDelete] = useState<SequenciaInterface | null>(null);

  // --- Funções ---
  const fetchSequencias = async () => {
    setIsLoading(true);
    setError(null); // <-- Reseta o erro
    try {
      const data = await getSequencias();
      setSequencias(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar as configurações de sequência.';
      setError(errorMessage); // <-- Seta o erro
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSequencias();
  }, []);

  // Abrir modal de criação (padrão ClientePage)
  const handleOpenCreateModal = () => {
    setSequenciaToEdit(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição (padrão ClientePage)
  const handleOpenEditModal = (sequencia: SequenciaInterface) => {
    setSequenciaToEdit(sequencia);
    setIsModalOpen(true);
  };

  // Fechar modal de formulário (padrão ClientePage)
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSequenciaToEdit(null);
  };

  // Abrir modal de confirmação (padrão ClientePage)
  const confirmDelete = (nome: string) => {
    const sequencia = sequencias.find((s) => s.nome === nome);
    if (!sequencia) return;
    setSequenciaToDelete(sequencia);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão (padrão ClientePage)
  const handleDeleteSequencia = async () => {
    if (!sequenciaToDelete) return;
    try {
      await deleteSequencia(sequenciaToDelete.nome);
      setSequencias((prev) =>
        prev.filter((s) => s.nome !== sequenciaToDelete.nome)
      );
      toast.success('Sequência excluída com sucesso!');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao excluir a sequência.';
      toast.error(errorMessage);
    } finally {
      setIsConfirmModalOpen(false);
      setSequenciaToDelete(null);
    }
  };

  // Cancelar exclusão (padrão ClientePage)
  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setSequenciaToDelete(null);
  };

  // Sucesso no formulário (padrão ClientePage)
  const handleSuccess = () => {
    fetchSequencias();
    handleCloseModal(); // <-- Fecha o modal de formulário
  };

  // --- JSX ---
  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <title>Configurações</title>
        <h1 className="text-3xl font-bold text-gray-800">Configurações do Sistema</h1>
        <Button 
          onClick={handleOpenCreateModal} 
          // Aplica o mesmo estilo do botão de ClientePage
          className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
        >
          Nova Sequência
        </Button>
      </header>

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        
        {!isLoading && !error && (
          <>
            {/* Mensagem informativa */}
            <p className="text-sm text-gray-600 mb-4">
              Gerencie as sequências de códigos e outros parâmetros do sistema.
              A sequência 'evento' é protegida e não pode ser excluída.
            </p>
            <SequenciaList
              sequencias={sequencias}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />
          </>
        )}
      </main>

      {/* Modal de criação/edição */}
      <SequenciaFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        sequenciaToEdit={sequenciaToEdit}
      />

      {/* Modal de confirmação de exclusão */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message={`Tem certeza que deseja excluir a sequência '${sequenciaToDelete?.nome}'? Esta ação não pode ser desfeita.`}
        onConfirm={handleDeleteSequencia}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default SequenciaPage;