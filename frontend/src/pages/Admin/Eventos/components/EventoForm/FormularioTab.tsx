import { useState } from 'react';
import { PlusCircleIcon, PencilIcon, TrashIcon, ChevronDownIcon } from 'lucide-react'; // ✅ Import do Chevron
import { toast } from 'react-toastify';

// Tipos e Serviços
import { type FormularioInterface } from '@/types/Evento/EventoInterface'; 
import { deleteFormulario } from '@/api/Formulario/formularioService'; 

// Componentes
import { cn } from "@/lib/utils"; // ✅ Import do 'cn'
import { Button } from '@/components/ui/Button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import FormularioModal from '@/pages/Admin/Formularios/components/FormularioModal';

interface FormularioTabProps {
  formularios?: FormularioInterface[]; 
  eventoId: number; 
  onRefresh: () => void; 
}

type ModalState = {
  isOpen: boolean;
  data: FormularioInterface | null;
}

const FormularioTab = ({ formularios = [], eventoId, onRefresh }: FormularioTabProps) => {
  const [modalState, setModalState] = useState<ModalState>({ isOpen: false, data: null });
  
  // ✅ Constante de Estilo de Foco
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const handleOpenModal = (data: FormularioInterface | null) => {
    setModalState({ isOpen: true, data });
  };

  const handleCloseModal = () => {
    setModalState({ isOpen: false, data: null });
  };

  const handleSuccess = () => {
    handleCloseModal();
    onRefresh(); 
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
    <section className="p-3 bg-white rounded-lg shadow-md">
      <div className="flex justify-end items-center mb-4 pb-2">
        <Button
          type="button"
          onClick={() => handleOpenModal(null)}
          variant="default"
          className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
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

        {/* ✅ Accordion "Flush": <Accordion> fora do map */}
        <Accordion type="single" collapsible className="w-full">
          {formularios.map((form) => (
            // ✅ <AccordionItem> dentro do map
            <AccordionItem value={`form-${form.id}`} key={form.id}>
              
              <div className="flex items-center justify-between w-full p-4">
                <AccordionTrigger className={cn(
                  "group flex-1 text-left p-0 hover:no-underline mr-4 rounded-sm",
                  focusStyle
                )}>
                  <div className="flex items-center justify-between w-full">
                    <h4 className="text-lg font-semibold text-[#2d2d2d] group-hover:text-[#e30613] transition-colors">
                      {form.titulo}
                    </h4>
                    <ChevronDownIcon className="h-5 w-5 shrink-0 text-gray-500 transition-transform duration-300 group-data-[state=open]:rotate-180" />
                  </div>
                </AccordionTrigger>

                {/* ✅ Botões de Ação (ghost) */}
                <div className="flex items-center space-x-2 pl-4" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Editar Formulário"
                    onClick={() => handleOpenModal(form)}
                    className={cn("text-gray-600 hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                  >
                    <PencilIcon size={16} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remover Formulário"
                    onClick={() => handleDelete(form.id)}
                    className={cn("text-red-500 hover:text-red-700 hover:bg-red-50", focusStyle)}
                  >
                    <TrashIcon size={16} />
                  </Button>
                </div>
              </div>
              
              {/* ✅ Conteúdo com animação de slide */}
              <AccordionContent className={cn(
                "p-4 pt-0 space-y-4 overflow-hidden",
                "data-[state=closed]:animate-accordion-up",
                "data-[state=open]:animate-accordion-down"
              )}>
                <div className="">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descrição:</label>
                  <p className="text-sm text-gray-600 mb-4">{form.descricao}</p>
                  
                  {/* ✅ Subtítulo com cor #2d2d2d */}
                  <h6 className="text-base font-semibold text-[#2d2d2d] mb-2">Campos Registrados:</h6>
                  <ul className="list-disc pl-5 space-y-1">
                    {form.campos.map((campo) => (
                      <li key={campo.id} className="text-sm">
                        {/* ✅ Texto do label mais escuro para hierarquia */}
                        <span className="font-medium text-gray-800">{campo.label}</span> 
                        <span className="text-gray-500"> ({campo.tipo_campo})</span>
                        {campo.obrigatorio && <span className="ml-2 text-red-600 font-semibold">(Obrigatório)</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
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