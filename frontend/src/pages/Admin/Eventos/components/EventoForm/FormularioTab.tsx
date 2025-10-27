import { useState } from 'react';
import { PlusCircleIcon, PencilIcon, TrashIcon } from 'lucide-react';
import { toast } from 'react-toastify';

// Tipos e Serviços
// Assegure que EventoInterface.ts define FormularioInterface
// para corresponder ao JSON.
import { type FormularioInterface } from '@/types/Evento/EventoInterface'; 
import { deleteFormulario } from '@/api/Formulario/formularioService'; 

// Componentes
import { Button } from '@/components/ui/Button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import FormularioModal from '@/pages/Admin/Formularios/components/FormularioModal';

interface FormularioTabProps {
  // A lista de formulários vem do 'initialData.formularios'
  formularios?: FormularioInterface[]; 
  // O ID do evento é necessário para criar/associar novos formulários
  eventoId: number; 
  // Função para o EventoForm recarregar os dados do evento
  onRefresh: () => void; 
}

// Tipo para o estado do modal
type ModalState = {
  isOpen: boolean;
  data: FormularioInterface | null;
}

const FormularioTab = ({ formularios = [], eventoId, onRefresh }: FormularioTabProps) => {
  const [modalState, setModalState] = useState<ModalState>({ isOpen: false, data: null });

  const handleOpenModal = (data: FormularioInterface | null) => {
    setModalState({ isOpen: true, data });
  };

  const handleCloseModal = () => {
    setModalState({ isOpen: false, data: null });
  };

  const handleSuccess = () => {
    handleCloseModal();
    onRefresh(); // Informa o EventoForm para recarregar os dados
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Tem certeza que deseja excluir este formulário? Esta ação não pode ser desfeita.")) {
      return;
    }
    try {
      await deleteFormulario(id);
      toast.success("Formulário excluído com sucesso.");
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir formulário.");
    }
  };

  return (
    <section className="p-6 bg-white rounded-lg shadow-md border">
      <div className="flex justify-between items-center mb-4 pb-2 border-b">
        <h3 className="text-lg font-medium text-gray-700">Gerenciar Formulários</h3>
        <Button
          type="button"
          onClick={() => handleOpenModal(null)}
          className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
          variant="outline"
        >
          <PlusCircleIcon className="w-4 h-4 mr-2" />
          Cadastrar Novo Formulário
        </Button>
      </div>

      <div className="space-y-4">
        {formularios.length === 0 && (
          <p className="text-sm text-gray-500 italic text-center py-4">
            Nenhum formulário cadastrado para este evento.
          </p>
        )}

        {/* Itera sobre os formulários recebidos via props */}
        {formularios.map((form) => (
          <Accordion type="single" collapsible key={form.id} className="w-full bg-white rounded-lg shadow-sm border">
            <AccordionItem value={`form-${form.id}`} className="border-b-0">
              
              <div className="flex items-center justify-between w-full p-4">
                <AccordionTrigger className="p-0 hover:no-underline flex-1 mr-4">
                  <div className="text-left">
                    <h4 className="text-lg font-semibold text-gray-900">
                      {form.titulo} {/* */}
                    </h4>
                  </div>
                </AccordionTrigger>

                {/* Botões de Ação (Editar/Remover) */}
                <div className="flex items-center space-x-2 pl-4" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="default"
                    size="icon"
                    aria-label="Editar Formulário"
                    onClick={() => handleOpenModal(form)}
                  >
                    <PencilIcon size={16} className="text-amber-600" />
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    aria-label="Remover Formulário"
                    onClick={() => handleDelete(form.id)}
                  >
                    <TrashIcon size={16} color='red' />
                  </Button>
                </div>
              </div>
              
              <AccordionContent className="p-4 pt-0 space-y-4">
                <div className="border-t pt-4">
                  <p className="text-sm text-gray-600 mb-4">{form.descricao}</p> {/* */}
                  
                  <h6 className="text-base font-semibold text-gray-800 mb-2">Campos Registrados:</h6>
                  <ul className="list-disc pl-5 space-y-1">
                    {/* Itera sobre os campos do formulário */}
                    {form.campos.map((campo) => (
                      <li key={campo.id} className="text-sm">
                        <span className="font-medium text-gray-700">{campo.label}</span> {/* */}
                        <span className="text-gray-500"> ({campo.tipo_campo})</span> {/* */}
                        {campo.obrigatorio && <span className="ml-2 text-red-600 font-semibold">(Obrigatório)</span>} {/* */}
                      </li>
                    ))}
                  </ul>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        ))}
      </div>

      {/* Renderização do Modal */}
      {modalState.isOpen && (
        <FormularioModal
          isOpen={modalState.isOpen}
          onClose={handleCloseModal}
          onSuccess={handleSuccess}
          eventoId={eventoId}
          formularioToEdit={modalState.data}
        />
      )}
    </section>
  );
};

export default FormularioTab;