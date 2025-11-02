'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { type UsuarioInterface } from '../../../types/Usuario/UsuarioInterface'; //
import { getUsuarios, deleteUsuario } from '../../../api/Usuario/usuarioService'; //
import UsuarioList from './components/UsuarioList';
import UsuarioFormModal from './components/UsuarioFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const UsuariosPage = () => {
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioInterface | null>(null);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [usuarioToDelete, setUsuarioToDelete] = useState<UsuarioInterface | null>(null);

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

  const handleSuccess = () => {
    fetchUsuarios();
    handleCloseModal();
  };

  return (
    <div className="container mx-auto p-4">
      <title>Usuários</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Usuários</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Novo Usuário</Button>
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