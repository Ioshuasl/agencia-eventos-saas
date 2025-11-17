// src/pages/Admin/Usuarios/index.tsx (Refatorado)

'use client';

import { useState, useEffect, useMemo } from 'react'; // <-- 1. Importa useMemo
import { toast } from 'react-toastify';
import { type UsuarioInterface } from '../../../types/Usuario/UsuarioInterface'; 
import { getUsuarios, deleteUsuario } from '../../../api/Usuario/usuarioService'; 
import UsuarioList from './components/UsuarioList';
import UsuarioFormModal from './components/UsuarioFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '@/components/ui/Button';
import UsuarioFilters from './components/UsuarioFilters'; // <-- 2. Importa os Filtros

const UsuariosPage = () => {
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]); // Lista Mestre
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioInterface | null>(null);

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [usuarioToDelete, setUsuarioToDelete] = useState<UsuarioInterface | null>(null);
  
  // --- 3. Adiciona estado para os filtros ---
  const [filters, setFilters] = useState({
    nome: '',
    cpf: '',
  });

  // --- 4. Adiciona os handlers para os filtros ---
  const handleFilterChange = (filterName: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({
      nome: '',
      cpf: '',
    });
  };
  // ----------------------------------------

  const fetchUsuarios = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getUsuarios(); 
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

  // --- 5. Lógica de filtragem ---
  const filteredUsuarios = useMemo(() => {
    return usuarios.filter(u => {
      // Remove não-dígitos do CPF para uma busca flexível
      const filtroCpfLimpo = filters.cpf.replace(/\D/g, '');
      const usuarioCpfLimpo = u.cpf ? u.cpf.replace(/\D/g, '') : '';

      if (filters.nome && !u.nome.toLowerCase().includes(filters.nome.toLowerCase())) {
        return false;
      }
      if (filtroCpfLimpo && !usuarioCpfLimpo.includes(filtroCpfLimpo)) {
        return false;
      }
      return true; // Passou em todos os filtros
    });
  }, [usuarios, filters]); // Recalcula quando a lista mestre ou os filtros mudam
  // ------------------------------
  
  // ... (funções de handle* (modal/delete) mantidas) ...
  const handleOpenCreateModal = () => {
    setEditingUsuario(null);
    setIsModalOpen(true);
  };
  const handleOpenEditModal = (usuario: UsuarioInterface) => { 
    setEditingUsuario(usuario);
    setIsModalOpen(true);
  };
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUsuario(null);
  };
  const confirmDelete = (id: number) => {
    const usuario = usuarios.find((u) => u.id === id);
    if (!usuario) return;
    setUsuarioToDelete(usuario);
    setIsConfirmModalOpen(true);
  };
  const handleDeleteUsuario = async () => {
    if (!usuarioToDelete) return;
    try {
      await deleteUsuario(usuarioToDelete.id); 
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
        {/* --- 6. Adiciona o componente de filtros --- */}
        <UsuarioFilters 
          filters={filters} 
          onFilterChange={handleFilterChange} 
          onResetFilters={resetFilters} 
        />

        {isLoading && <p className="text-center text-gray-500">Carregando usuários...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        
        {!isLoading && !error && (
          <>
            {/* 7. Adiciona contagem e passa a lista filtrada */}
            <p className="text-sm text-gray-600 mb-4">
              Exibindo {filteredUsuarios.length} de {usuarios.length} usuários.
            </p>
            <UsuarioList
              usuarios={filteredUsuarios}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />
          </>
        )}
      </main>

      {/* ... (Modais mantidos) ... */}
      <UsuarioFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        usuarioToEdit={editingUsuario}
      />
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