import { useState, useEffect } from 'react';
import { PlusCircleIcon } from 'lucide-react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner

// Componentes
import FormularioList from './components/FormularioList';
import FormularioModal from './components/FormularioModal';
import { Button } from '@/components/ui/Button';

// API e Tipos
import { getFormularios, deleteFormulario } from '@/api/Formulario/formularioService';
import { type FormularioInterface } from '@/types/Formulario/FormularioInterface';

// Estado para o modal
type ModalState = {
  isOpen: boolean;
  formularioToEdit: FormularioInterface | null;
}

const FormularioPage = () => {
  const [formularios, setFormularios] = useState<FormularioInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalState, setModalState] = useState<ModalState>({ isOpen: false, formularioToEdit: null });

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // Função para buscar dados
  const fetchFormularios = async () => {
    try {
      setIsLoading(true);
      const data = await getFormularios();
      setFormularios(data);
    } catch (error) {
      console.error("Erro ao buscar formulários:", error);
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro de carregamento", {
        description: "Não foi possível carregar a lista de formulários."
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFormularios();
  }, []);

  // --- Handlers ---

  const handleOpenCreateModal = () => {
    setModalState({ isOpen: true, formularioToEdit: null });
  };

  const handleOpenEditModal = (formulario: FormularioInterface) => {
    setModalState({ isOpen: true, formularioToEdit: formulario });
  };

  const handleCloseModal = () => {
    setModalState({ isOpen: false, formularioToEdit: null });
  };

  const handleModalSuccess = () => {
    handleCloseModal();
    fetchFormularios(); 
  };

  const handleDelete = async (id: number) => {
    // Nota: Idealmente, substituir este window.confirm por um componente ConfirmModal do Shadcn futuramente
    if (window.confirm("Tem certeza que deseja excluir este formulário? Esta ação não pode ser desfeita.")) {
      try {
        await deleteFormulario(id);
        
        // 👇 [MUDANÇA] Sonner
        toast.success("Formulário excluído", {
          description: "O modelo foi removido com sucesso."
        });
        
        fetchFormularios();
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || 'Erro ao excluir formulário.';
        // 👇 [MUDANÇA] Sonner
        toast.error("Erro ao excluir", {
          description: errorMessage
        });
      }
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <title>Formulários</title>
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#2d2d2d]">Gestão de Formulários</h1>
          <p className="text-gray-600 mt-1">
            Crie e gerencie os modelos (templates) de formulários usados nos eventos.
          </p>
        </div>
        <Button
          onClick={handleOpenCreateModal}
          className={`bg-[#e30613] text-white hover:bg-[#e30613]/90 ${focusStyle}`}
        >
          <PlusCircleIcon className="w-5 h-5 mr-2" />
          Novo Formulário
        </Button>
      </div>

      <FormularioList
        formularios={formularios}
        onEdit={handleOpenEditModal}
        onDelete={handleDelete}
        isLoading={isLoading}
      />

      {modalState.isOpen && (
        <FormularioModal
          isOpen={modalState.isOpen}
          onClose={handleCloseModal}
          onSuccess={handleModalSuccess}
          formularioToEdit={modalState.formularioToEdit}
        />
      )}
    </div>
  );
};

export default FormularioPage;