'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
// TODO: Ajuste os caminhos de importação
import { type UsuarioInterface } from '../../../types/Usuario/UsuarioInterface'; //
import { getUsuarios, deleteUsuario } from '../../../api/Usuario/usuarioService'; //

// Componentes
// TODO: Ajuste os caminhos de importação
import UsuarioList from './components/UsuarioList';
import UsuarioFormModal from './components/UsuarioFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const UsuariosPage = () => {
  // --- Estados ---
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de criação/edição
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioInterface | null>(null);

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [usuarioToDelete, setUsuarioToDelete] = useState<UsuarioInterface | null>(null);

  // --- Funções ---
  const fetchUsuarios = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getUsuarios(); //
      setUsuarios(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de usuários.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsuarios();
  }, []);

  // Abrir modal de criação
  const handleOpenCreateModal = () => {
    setEditingUsuario(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição
  const handleOpenEditModal = (usuario: UsuarioInterface) => { //
    setEditingUsuario(usuario);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUsuario(null);
  };

  // Abrir modal de confirmação
  const confirmDelete = (id: number) => {
    const usuario = usuarios.find((u) => u.id === id);
    if (!usuario) return;
    setUsuarioToDelete(usuario);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão
  const handleDeleteUsuario = async () => {
    if (!usuarioToDelete) return;

    try {
      await deleteUsuario(usuarioToDelete.id); //
      setUsuarios((prev) =>
        prev.filter((usuario) => usuario.id !== usuarioToDelete.id)
      );
      toast.success('Usuário excluído com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o usuário.');
    } finally {
      setIsConfirmModalOpen(false);
      setUsuarioToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setUsuarioToDelete(null);
  };

  // Callback de sucesso para o modal de formulário
  const handleSuccess = () => {
    fetchUsuarios(); // Recarrega a lista
    handleCloseModal(); // Fecha o modal de formulário
  };

  // --- JSX ---
  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Usuários</h1>
        <Button onClick={handleOpenCreateModal}>Novo Usuário</Button>
      </header>

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando usuários...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <UsuarioList
            usuarios={usuarios}
            onEdit={handleOpenEditModal}
            onDelete={confirmDelete}
          />
        )}
      </main>

      {/* Modal de criação/edição */}
      <UsuarioFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        usuarioToEdit={editingUsuario}
      />

      {/* Modal de confirmação de exclusão */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteUsuario}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default UsuariosPage;