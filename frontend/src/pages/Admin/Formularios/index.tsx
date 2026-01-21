'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { 
  Plus, 
  Loader2, 
} from 'lucide-react';

// API e Tipos
import { getFormularios, deleteFormulario } from '@/api/Formulario/formularioService';
import { type FormularioInterface } from '@/types/Formulario/FormularioInterface';

// Componentes
import FormularioList from './components/FormularioList';
import FormularioModal from './components/FormularioModal';
import ConfirmModal from '@/components/ui/ConfirmModal';

const FormularioPage = () => {
  const [formularios, setFormularios] = useState<FormularioInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Estados de Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFormulario, setEditingFormulario] = useState<FormularioInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [formularioToDelete, setFormularioToDelete] = useState<number | null>(null);

  const fetchFormularios = async () => {
    setIsLoading(true);
    try {
      const data = await getFormularios();
      // Ordenar por ID ou Nome se necessário
      setFormularios(data);
    } catch (error) {
      toast.error("Erro ao carregar formulários.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFormularios();
  }, []);

  // Handlers
  const handleOpenCreate = () => {
    setEditingFormulario(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (formulario: FormularioInterface) => {
    setEditingFormulario(formulario);
    setIsModalOpen(true);
  };

  const confirmDelete = (id: number) => {
    setFormularioToDelete(id);
    setIsConfirmModalOpen(true);
  };

  const handleDelete = async () => {
    if (!formularioToDelete) return;
    try {
      await deleteFormulario(formularioToDelete);
      toast.success("Formulário excluído com sucesso.");
      fetchFormularios();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao excluir formulário.");
    } finally {
      setIsConfirmModalOpen(false);
      setFormularioToDelete(null);
    }
  };

  return (
    <div className="w-full min-h-full p-4 md:p-8 space-y-6">
      <title>Formulários</title>
      
      {/* HEADER */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Modelos de Formulário</h1>
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Crie templates de avaliação para os eventos.</p>
        </div>
        
        <button 
          onClick={handleOpenCreate}
          className="shrink-0 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <Plus className="w-5 h-5 sm:mr-2" />
          <span className="hidden sm:inline">Novo Modelo</span> 
          <span className="sm:hidden">Novo</span> 
        </button>
      </header>

      {/* CONTEÚDO */}
      <main>
        {isLoading ? (
          <div className="flex justify-center items-center py-20 flex-col gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
            <p className="text-gray-500">Carregando modelos...</p>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-end mb-4 px-1">
               <p className="text-sm text-gray-600">
                Total de modelos: <strong>{formularios.length}</strong>
               </p>
            </div>

            <FormularioList
              formularios={formularios}
              onEdit={handleOpenEdit}
              onDelete={confirmDelete}
            />
          </>
        )}
      </main>

      {/* MODAIS */}
      <FormularioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => { setIsModalOpen(false); fetchFormularios(); }}
        formularioToEdit={editingFormulario}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onConfirm={handleDelete}
        onCancel={() => setIsConfirmModalOpen(false)}
        title="Excluir Formulário"
        message="Tem certeza que deseja excluir este modelo? Isso não afetará avaliações já preenchidas."
      />
    </div>
  );
};

export default FormularioPage;