import { useEffect } from 'react';
import { useForm, useFieldArray, useWatch, type SubmitHandler, type Resolver, type Control, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { PlusCircleIcon, TrashIcon } from 'lucide-react';

// Schemas e Tipos
import { 
  formularioSchema, 
  type FormularioFormData, 
} from '@/schemas/FormularioSchema';
import { type FormularioInterface } from '@/types/Evento/EventoInterface'; 
import { 
  createFormulario, 
  updateFormulario, 
  type FormularioCreateApiPayload,
  type FormularioUpdateApiPayload
} from '@/api/Formulario/formularioService';

// Componentes de UI
import { cn } from "@/lib/utils"; 
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
// Import do Select (Funciona após 'npx shadcn-ui@latest add select')
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// --- (Sem alteração) ---
const TIPOS_DE_CAMPO = [
  { value: "texto", label: "Texto" },
  { value: "numero", label: "Número" },
  { value: "data", label: "Data" },
  { value: "booleano", label: "Sim/Não" },
  { value: "selecao", label: "Seleção (Opções)" }, 
  { value: "arquivo", label: "Envio de Arquivo" },
  { value: "email", label: "Email" },
];

// --- ✅ (CORRIGIDO) Definição de props do OpcoesCampo atualizada ---
const OpcoesCampo = ({ control, index, focusStyle }: { 
  control: Control<FormularioFormData>, 
  index: number, 
  focusStyle: string // <-- Prop 'focusStyle' adicionada
}) => {
  const tipo = useWatch({
    control,
    name: `campos.${index}.tipo_campo`
  });

  const showOpcoes = tipo === 'selecao';
  if (!showOpcoes) return null;

  return (
    <div className="col-span-12">
      <label htmlFor={`campos.${index}.opcoes_str`} className="block text-sm font-medium text-gray-700 mb-1">
        Opções (uma por linha)
      </label>
      <Textarea
        id={`campos.${index}.opcoes_str`}
        {...control.register(`campos.${index}.opcoes_str`)}
        className={cn("border-gray-300", focusStyle)} // Foco aplicado
        rows={3}
      />
    </div>
  );
};

interface FormularioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  eventoId: number;
  formularioToEdit: FormularioInterface | null;
}

const FormularioModal = ({ isOpen, onClose, onSuccess, eventoId, formularioToEdit }: FormularioModalProps) => {
  const isEditing = !!formularioToEdit;

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormularioFormData>({
    resolver: zodResolver(formularioSchema) as Resolver<FormularioFormData>,
  });

  const { fields: camposFields, append: appendCampo, remove: removeCampo } = useFieldArray({
    control,
    name: "campos",
  });

  useEffect(() => {
    if (isOpen) {
      if (isEditing && formularioToEdit) {
        reset({
          ...formularioToEdit,
          campos: formularioToEdit.campos.map(c => ({
            id: c.id,
            label: c.label,
            tipo_campo: c.tipo_campo as any,
            obrigatorio: c.obrigatorio,
            opcoes_str: c.opcoes ? c.opcoes.join('\n') : null,
          })),
        });
      } else {
        reset({
          titulo: '',
          descricao: '',
          evento_id: eventoId,
          campos: [],
        });
      }
    }
  }, [isOpen, isEditing, formularioToEdit, reset, eventoId]);

  const onSubmit: SubmitHandler<FormularioFormData> = async (data) => {
    try {
      if (isEditing && formularioToEdit) {
        const payload: FormularioUpdateApiPayload = {
          titulo: data.titulo,
          descricao: data.descricao,
          campos: data.campos.map((c, index) => ({
            id: c.id, 
            label: c.label,
            tipo_campo: c.tipo_campo,
            obrigatorio: c.obrigatorio,
            opcoes: c.opcoes_str ? c.opcoes_str.split('\n').filter(Boolean) : null,
            ordem: index, 
          }))
        };
        await updateFormulario(formularioToEdit.id, payload);
        toast.success("Formulário atualizado com sucesso!");

      } else {
        const payload: FormularioCreateApiPayload = {
          titulo: data.titulo,
          descricao: data.descricao,
          evento_id: eventoId,
          campos: data.campos.map((c, index) => ({
            label: c.label,
            tipo_campo: c.tipo_campo,
            obrigatorio: c.obrigatorio,
            opcoes: c.opcoes_str ? c.opcoes_str.split('\n').filter(Boolean) : null,
            ordem: index, 
          }))
        };
        await createFormulario(payload);
        toast.success("Formulário criado com sucesso!");
      }
      onSuccess();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar formulário.';
      toast.error(errorMessage);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-[#2d2d2d]">
            {isEditing ? "Editar Formulário" : "Novo Formulário"}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? "Altere os dados do formulário." : "Crie um novo formulário para este evento."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Input
            id="titulo"
            label="Título do Formulário *"
            {...register('titulo')}
            error={errors.titulo?.message}
            className={`${cn(focusStyle)} w-full`}
          />
          <div>
            <label htmlFor="descricao" className="block text-sm font-medium text-gray-700 mb-1">
              Descrição
            </label>
            <Textarea
              id="descricao"
              {...register('descricao')}
              className={cn("border-gray-300", focusStyle)}
            />
          </div>

          <div>
            <h4 className="text-lg font-medium text-[#2d2d2d] mb-3">Campos do Formulário</h4>
            <div className="space-y-4">
              {camposFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-12 gap-4 p-4 border border-gray-300 rounded-md relative items-end bg-gray-50/70">
                  
                  <div className="col-span-12 md:col-span-6">
                    <Input
                      id={`campos.${index}.label`}
                      label="Título do Campo *"
                      {...register(`campos.${index}.label`)}
                      error={errors.campos?.[index]?.label?.message}
                      className={cn(focusStyle)} 
                    />
                  </div>

                  <div className="col-span-12 md:col-span-3">
                    <label htmlFor={`campos.${index}.tipo_campo`} className="block text-sm font-medium text-gray-700">Tipo *</label>
                    <Controller
                      name={`campos.${index}.tipo_campo`}
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                          <SelectTrigger className={cn("w-full mt-1 bg-white", focusStyle)}>
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {TIPOS_DE_CAMPO.map(tipo => (
                              <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.campos?.[index]?.tipo_campo && <p className="mt-1 text-sm text-red-600">{errors.campos?.[index]?.tipo_campo?.message}</p>}
                  </div>

                  <div className="col-span-8 md:col-span-2">
                    <div className="flex items-center space-x-2 pb-2">
                      <Checkbox
                        id={`campos.${index}.obrigatorio`}
                        {...register(`campos.${index}.obrigatorio`)}
                        className={cn("data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]", focusStyle)}
                      />
                      <label htmlFor={`campos.${index}.obrigatorio`} className="text-sm font-medium">Obrigatório</label>
                    </div>
                  </div>

                  <div className="col-span-4 md:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCampo(index)}
                      className={cn("mb-1 text-red-500 hover:text-red-700 hover:bg-red-50", focusStyle)}
                    >
                      <TrashIcon size={16} />
                    </Button>
                  </div>
                  
                  {/* ✅ (CORRIGIDO) Prop 'focusStyle' sendo passada corretamente */}
                  <OpcoesCampo control={control} index={index} focusStyle={focusStyle} />

                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                className={cn("border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                onClick={() => appendCampo({ label: '', tipo_campo: 'texto' as any, obrigatorio: false, opcoes_str: null })}
              >
                <PlusCircleIcon className="w-4 h-4 mr-2" />
                Adicionar Campo
              </Button>
            </div>
            {errors.campos && typeof errors.campos === 'object' && !Array.isArray(errors.campos) && (
              <p className="mt-2 text-sm text-red-600">{errors.campos.message}</p>
            )}
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
            >
              {isSubmitting ? "Salvando..." : (isEditing ? "Salvar Alterações" : "Criar Formulário")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FormularioModal;