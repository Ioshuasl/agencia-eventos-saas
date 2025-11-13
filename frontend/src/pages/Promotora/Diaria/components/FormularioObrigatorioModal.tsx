// FormularioObrigatorioModal.tsx

import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
import { 
  submitRespostasFormulario, 
  type RespostaFormularioPayload 
} from '@/api/Formulario/respostaFormularioService';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button'; // <-- (1) IMPORTAR O BOTÃO NORMAL
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Checkbox } from '@/components/ui/checkbox'; 
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { MomentoEnum } from '@/enum/MomentoEnum'; 
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';
import { cn } from '@/lib/utils'; // (Opcional, para layout do footer)

interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}
type FormTriggerContext = 'entrada' | 'saida' | 'meio' | null; 

interface FormularioObrigatorioModalProps {
  isOpen: boolean;
  trigger: FormTriggerContext;
  diariaId: number;
  formularios: FormularioComCampos[];
  onFormSubmitSuccess: (novasRespostas: RespostaFormularioInterface[]) => void;
  onClose: () => void; // <-- (2) RECEBER A NOVA PROP
}

const FormularioObrigatorioModal: React.FC<FormularioObrigatorioModalProps> = ({
  isOpen, trigger, diariaId, formularios, onFormSubmitSuccess, onClose // <-- (3) EXTRAIR A PROP
}) => {
  const { control, handleSubmit, formState: { isSubmitting }, reset } = useForm();
  const [totalCamposVisiveis, setTotalCamposVisiveis] = useState(0);

  // ... (useEffect mantido como estava)
  useEffect(() => {
    if (isOpen && trigger) {
      const total = formularios.reduce((acc, form) => {
        const camposDoForm = form.campos.filter(c => 
          (c.momento_preenchimento || []).includes(trigger as MomentoEnum)
        ).length;
        return acc + camposDoForm;
      }, 0);

      setTotalCamposVisiveis(total);

      if (total === 0) {
        toast.info("Nenhum formulário adicional necessário para este ponto.");
        onFormSubmitSuccess([]); 
      }
    }
  }, [isOpen, trigger, formularios, onFormSubmitSuccess]);
  // ... (onFormularioSubmit mantido como estava)
  const onFormularioSubmit = async (data: any) => {
    // ... (lógica de submit)
    const respostasPayload = Object.keys(data)
      .filter(key => data[key] !== undefined) 
      .map(key => ({
        campo_id: parseInt(key.replace('campo_', '')),
        resposta: typeof data[key] === 'boolean' ? (data[key] ? 'sim' : 'nao') : data[key]
      }));

    const payload: RespostaFormularioPayload = {
      dia_trabalho_id: diariaId,
      respostas: respostasPayload
    };

    try {
      const novasRespostas = await submitRespostasFormulario(payload); 
      toast.success(`Formulário de ${trigger} enviado com sucesso!`);
      reset(); 
      onFormSubmitSuccess(novasRespostas);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao enviar respostas. Tente novamente.");
    }
  };


  const title = trigger === 'entrada' ? 'Formulário de Entrada' : (trigger === 'saida' ? 'Formulário de Saída' : 'Formulário Intermediário');
  const description = `Preenchimento obrigatório para registrar o ponto de ${trigger}.`;

  // --- (4) LÓGICA DE CANCELAMENTO ---
  // Define se o modal pode ser fechado (clicando fora ou no 'X')
  const isCancelable = trigger === 'meio';

  const handleModalChange = (open: boolean) => {
    // Só permite fechar (ir de 'open' para 'false') se for cancelável
    if (!open && isCancelable) {
      onClose();
    }
  };
  // ----------------------------------

  if (totalCamposVisiveis === 0) {
    return null;
  }

  return (
    // --- (5) ADICIONAR O 'onOpenChange' ---
    <Dialog open={isOpen} onOpenChange={handleModalChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {formularios.length > 0 ? (
          <form onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6 py-4">
            
            {/* ... (Lógica de renderização dos campos mantida) ... */}
            {formularios.map(form => {
              const camposVisiveis = form.campos.filter(campo => {
                return (campo.momento_preenchimento || []).includes(trigger! as MomentoEnum);
              });

              if (camposVisiveis.length === 0) return null;

              return (
                <div key={form.id} className="space-y-4 border-b pb-4 last:border-b-0">
                  <h3 className="text-lg font-semibold text-gray-800">Formulário de {form.tipo_evento?.nome}</h3>
                  
                  {camposVisiveis.map(campo => (
                    <Controller
                      key={campo.id}
                      name={`campo_${campo.id}`}
                      control={control}
                      defaultValue={campo.tipo_campo === TipoCampoEnum.Booleano ? false : ""}
                      render={({ field }) => {
                        // ... (Switch/Case para todos os tipos de campo mantido) ...
                        switch (campo.tipo_campo) {
                          case TipoCampoEnum.Texto:
                            return (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                                <Textarea 
                                  id={field.name} 
                                  {...field}
                                  className="resize-none"
                                />
                              </div>
                            );
                          case TipoCampoEnum.Numero:
                            return (
                              <Input
                                id={field.name}
                                label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                                type="number"
                                {...field}
                                onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                                value={field.value ?? ''}
                              />
                            );
                          case TipoCampoEnum.Email:
                            return (
                              <Input
                                id={field.name}
                                label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                                type="email"
                                {...field}
                              />
                            );
                          case TipoCampoEnum.Data:
                            return (
                              <Input
                                id={field.name}
                                label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                                type="date"
                                {...field}
                              />
                            );
                          case TipoCampoEnum.Booleano:
                            return (
                              <div className="flex items-center space-x-2 pt-2">
                                <Checkbox
                                  id={field.name}
                                  checked={!!field.value}
                                  onCheckedChange={field.onChange}
                                  className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                                />
                                <Label htmlFor={field.name} className="font-medium">
                                  {`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                                </Label>
                              </div>
                            );
  
                          case TipoCampoEnum.Selecao:
                            return (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                                <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                                  <SelectTrigger id={field.name} className="w-full">
                                    <SelectValue placeholder="Selecione uma opção..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="">Selecione...</SelectItem>
                                    {campo.opcoes?.map(opcao => (
                                      <SelectItem key={opcao} value={opcao}>
                                        {opcao}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            );
                          
                          case TipoCampoEnum.Arquivo:
                            return (
                              <div className="space-y-2">
                                <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                                <Input
                                  id={field.name}
                                  type="file"
                                  onChange={(e) => field.onChange(e.target.files ? e.target.files[0].name : "")}
                                  onBlur={field.onBlur}
                                  name={field.name}
                                  ref={field.ref} label={''}                                />
                                <p className="text-xs text-gray-500">
                                  Atenção: Apenas o nome do arquivo será enviado.
                                </p>
                              </div>
                            );

                          default:
                            return (
                              <Input
                                id={field.name}
                                label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                                type="text"
                                {...field}
                              />
                            );
                        }
                      }}
                    />
                  ))}
                </div>
              );
            })}
            
            {/* --- (6) FOOTER ATUALIZADO --- */}
            <DialogFooter className={cn(isCancelable && "sm:justify-between")}>
              {/* Só mostra o botão 'Cancelar' se for cancelável */}
              {isCancelable && (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={onClose}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
              )}
              <LoadingButton
                type="submit"
                isLoading={isSubmitting}
                // Ocupa 100% da largura se for o único botão
                className={cn(!isCancelable && "w-full")}
              >
                Salvar e Continuar
              </LoadingButton>
            </DialogFooter>
          </form>
        ) : (
          <p className="text-gray-600 py-4">Nenhum formulário associado a este tipo de evento.</p>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FormularioObrigatorioModal;