import { useEffect, useState } from 'react';
import { useForm, Controller, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { Smartphone } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

import type { InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';
import { type InstanciaWhatsappFormData, instanciaWhatsappSchema } from '@/schemas/InstanciaWhatsappSchema';
import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { createInstancia, updateInstancia } from '@/api/Whatsapp/instanciaWhatsappService';
import { MaskedInput } from '@/components/ui/MaskedInput';
import { cn } from '@/lib/utils';

interface InstanciaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  instanciaToEdit: InstanciaWhatsappInterface | null;
}

const InstanciaFormModal = ({ isOpen, onClose, onSuccess, instanciaToEdit }: InstanciaFormModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!instanciaToEdit;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    watch
  } = useForm<InstanciaWhatsappFormData>({
    resolver: zodResolver(instanciaWhatsappSchema) as Resolver<InstanciaWhatsappFormData>,
    defaultValues: {
      nome_api: '',
      numero_telefone: '',
      funcoes_vinculadas: [],
      ativa: true
    }
  });

  const selectedFunctions = watch('funcoes_vinculadas');

  useEffect(() => {
    if (isOpen) {
      if (instanciaToEdit) {
        reset({
          nome_api: instanciaToEdit.nome_api,
          numero_telefone: instanciaToEdit.numero_telefone || '',
          funcoes_vinculadas: instanciaToEdit.funcoes_vinculadas || [],
          ativa: instanciaToEdit.ativa
        });
      } else {
        reset({
          nome_api: '',
          numero_telefone: '',
          funcoes_vinculadas: [],
          ativa: true
        });
      }
    }
  }, [isOpen, instanciaToEdit, reset]);

  const onSubmit = async (data: InstanciaWhatsappFormData) => {
    setIsSubmitting(true);
    console.log(data)
    try {
      if (isEditing && instanciaToEdit) {
        await updateInstancia(instanciaToEdit.id, data);
        // 👇 [MUDANÇA] Sonner
        toast.success("Instância atualizada", {
          description: "As configurações foram salvas com sucesso!"
        });
      } else {
        await createInstancia(data);
        // 👇 [MUDANÇA] Sonner
        toast.success("Instância criada", {
          description: "Nova conexão WhatsApp cadastrada."
        });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      const msg = error.response?.data?.message || "Erro ao salvar instância.";
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro na operação", {
        description: msg
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-white flex flex-col max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#e30613]" />
            {isEditing ? 'Editar Instância' : 'Nova Instância WhatsApp'}
          </DialogTitle>
          <DialogDescription>
            Configure a conexão com a Evolution API e defina responsabilidades.
          </DialogDescription>
        </DialogHeader>

        <form id="instancia-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5 py-4 flex-1 overflow-hidden flex flex-col">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nome da Instância (Slug API)"
              placeholder="ex: oppus_financeiro"
              {...register('nome_api')}
              error={errors.nome_api?.message}
              disabled={isEditing} 
              className="bg-gray-50"
            />

            <Controller
              name="numero_telefone"
              control={control}
              render={({ field: { onChange, onBlur, value, ref } }) => (
                <MaskedInput
                  id="numero_telefone"
                  label="Telefone (WhatsApp)"
                  mask="(00) 00000-0000"
                  unmask={true}
                  value={value || ''}
                  onAccept={(val) => onChange(val)}
                  onBlur={onBlur}
                  ref={ref}
                  error={errors.numero_telefone?.message}
                  className={cn(focusStyle)}
                />
              )}
            />
          </div>

          <div className="space-y-2 flex-1 flex flex-col min-h-0">
            <div className="flex justify-between items-center">
              <Label className="text-sm font-semibold text-gray-700">Funções Vinculadas</Label>
              <Badge variant="outline" className="text-xs font-normal">
                {selectedFunctions?.length || 0} selecionada(s)
              </Badge>
            </div>

            <p className="text-xs text-gray-500 mb-2">
              Selecione quais tipos de notificação serão enviadas através deste número.
            </p>

            <div className="border rounded-md p-1 flex-1 bg-gray-50/50">
              <ScrollArea className="h-[200px] px-3 py-2">
                <Controller
                  name="funcoes_vinculadas"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-1 gap-2">
                      {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
                        const isChecked = field.value?.includes(key);
                        return (
                          <div
                            key={key}
                            className={`flex items-start space-x-3 p-2 rounded-md border transition-all ${isChecked ? 'bg-white border-[#e30613]/30 shadow-sm' : 'border-transparent hover:bg-gray-100'}`}
                          >
                            <Checkbox
                              id={`func-${key}`}
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                if (checked) {
                                  field.onChange([...current, key]);
                                } else {
                                  field.onChange(current.filter((v) => v !== key));
                                }
                              }}
                              className="mt-0.5 data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]"
                            />
                            <div className="grid gap-1.5 leading-none">
                              <label
                                htmlFor={`func-${key}`}
                                className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer ${isChecked ? 'text-gray-900' : 'text-gray-600'}`}
                              >
                                {label}
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                />
              </ScrollArea>
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-yellow-50 p-3 rounded-md border border-yellow-100">
            <Checkbox
              id="ativa"
              {...register('ativa')}
              defaultChecked={true}
              className="data-[state=checked]:bg-yellow-600 data-[state=checked]:border-yellow-600"
            />
            <Label htmlFor="ativa" className="cursor-pointer text-yellow-800 font-medium">
              Instância Ativa
            </Label>
          </div>

        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button
            type="submit"
            form="instancia-form"
            disabled={isSubmitting}
            className="bg-[#e30613] hover:bg-[#e30613]/90"
          >
            {isSubmitting ? 'Salvando...' : 'Salvar Instância'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InstanciaFormModal;