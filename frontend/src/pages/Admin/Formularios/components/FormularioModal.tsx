import { useEffect } from 'react';
import { useForm, useFieldArray, useWatch, type SubmitHandler, type Resolver, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { PlusCircleIcon, TrashIcon } from 'lucide-react';

// Schemas e Tipos
import { 
  formularioSchema, 
  type FormularioFormData, 
} from '@/schemas/FormularioSchema';
import { type FormularioInterface } from '@/types/Evento/EventoInterface'; 
import { createFormulario, updateFormulario, type FormularioApiPayload } from '@/api/Formulario/formularioService';

// Componentes de UI
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

// Tipos de campo disponíveis (baseado no JSON)
const TIPOS_DE_CAMPO = [
  { value: "texto", label: "Texto Curto" },
  { value: "texto_longo", label: "Texto Longo" },
  { value: "numero", label: "Número" },
  { value: "booleano", label: "Sim/Não" },
  { value: "data", label: "Data" },
  { value: "email", label: "Email" },
  { value: "arquivo", label: "Envio de Arquivo" },
  { value: "selecao_unica", label: "Seleção Única" },
  { value: "selecao_multipla", label: "Seleção Múltipla" },
];

// Componente de Opções que observa o campo 'tipo_campo'
const OpcoesCampo = ({ control, index }: { control: Control<FormularioFormData>, index: number }) => {
  const tipo = useWatch({
    control,
    name: `campos.${index}.tipo_campo`
  });

  const showOpcoes = tipo === 'selecao_unica' || tipo === 'selecao_multipla';

  if (!showOpcoes) return null;

  return (
    <div className="col-span-12">
      <label htmlFor={`campos.${index}.opcoes_str`} className="block text-sm font-medium text-gray-700 mb-1">
        Opções (uma por linha)
      </label>
      <Textarea
        id={`campos.${index}.opcoes_str`}
        {...control.register(`campos.${index}.opcoes_str`)}
        className="border-gray-300"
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
      // Converte os dados do formulário para o payload da API
      const payload: FormularioApiPayload = {
        titulo: data.titulo,
        descricao: data.descricao,
        evento_id: eventoId,
        campos: data.campos.map((c) => ({
          label: c.label,
          tipo_campo: c.tipo_campo,
          obrigatorio: c.obrigatorio,
          opcoes: c.opcoes_str ? c.opcoes_str.split('\n').filter(Boolean) : null,
        }))
      };

      if (isEditing && formularioToEdit) {
        await updateFormulario(formularioToEdit.id, payload);
        toast.success("Formulário atualizado com sucesso!");
      } else {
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
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Formulário" : "Novo Formulário"}</DialogTitle>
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
          />
          <div>
            <label htmlFor="descricao" className="block text-sm font-medium text-gray-700 mb-1">
              Descrição
            </label>
            <Textarea
              id="descricao"
              {...register('descricao')}
              className="border-gray-300"
            />
          </div>

          <div className="border-t pt-4">
            <h4 className="text-lg font-medium text-gray-800 mb-3">Campos do Formulário</h4>
            <div className="space-y-4">
              {camposFields.map((field, index) => (
                // --- ALTERAÇÃO 2: Grid ajustado ---
                <div key={field.id} className="grid grid-cols-12 gap-4 p-4 border rounded-md relative items-end">
                  
                  {/* Título do Campo (maior) */}
                  <div className="col-span-12 md:col-span-6">
                    <Input
                      id={`campos.${index}.label`}
                      label="Título do Campo *"
                      {...register(`campos.${index}.label`)}
                      error={errors.campos?.[index]?.label?.message}
                    />
                  </div>

                  {/* Tipo (médio) */}
                  <div className="col-span-12 md:col-span-3">
                    <label htmlFor={`campos.${index}.tipo_campo`} className="block text-sm font-medium text-gray-700">Tipo *</label>
                    <select
                      id={`campos.${index}.tipo_campo`}
                      {...register(`campos.${index}.tipo_campo`)}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    >
                      <option value="">Selecione...</option>
                      {TIPOS_DE_CAMPO.map(tipo => (
                        <option key={tipo.value} value={tipo.value}>{tipo.label}</option>
                      ))}
                    </select>
                    {errors.campos?.[index]?.tipo_campo && <p className="mt-1 text-sm text-red-600">{errors.campos?.[index]?.tipo_campo?.message}</p>}
                  </div>

                  {/* Checkbox Obrigatório (pequeno) */}
                  <div className="col-span-8 md:col-span-2">
                    <div className="flex items-center space-x-2 pb-2"> {/* pb-2 para alinhar com os inputs */}
                      <Checkbox
                        id={`campos.${index}.obrigatorio`}
                        {...register(`campos.${index}.obrigatorio`)}
                      />
                      <label htmlFor={`campos.${index}.obrigatorio`} className="text-sm font-medium">Obrigatório</label>
                    </div>
                  </div>

                  {/* Botão Remover (mínimo) */}
                  <div className="col-span-4 md:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      onClick={() => removeCampo(index)}
                      className="mb-1" // Alinha com o campo de input
                    >
                      <TrashIcon size={16} color="red" />
                    </Button>
                  </div>
                  
                  {/* Campo condicional para Opções */}
                  <OpcoesCampo control={control} index={index} />

                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                className="border-green-500 text-green-500"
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
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : (isEditing ? "Salvar Alterações" : "Criar Formulário")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FormularioModal;