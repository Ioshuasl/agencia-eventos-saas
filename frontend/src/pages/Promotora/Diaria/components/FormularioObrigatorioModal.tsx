// FormularioObrigatorioModal.tsx

import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
import { 
  submitRespostasFormulario, 
  type RespostaFormularioPayload 
} from '@/api/Formulario/respostaFormularioService';

// Componentes UI
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button'; 
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
} from "@/components/ui/dialog";
import { Checkbox } from '@/components/ui/checkbox'; 
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Tipos e Enums
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { MomentoEnum } from '@/enum/MomentoEnum'; 
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';

// Utils e Ícones
import { cn } from '@/lib/utils';
import { FileIcon, X, Camera } from 'lucide-react'; 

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
  onClose: () => void;
}

const FormularioObrigatorioModal: React.FC<FormularioObrigatorioModalProps> = ({
  isOpen, trigger, diariaId, formularios, onFormSubmitSuccess, onClose
}) => {
  const { control, handleSubmit, formState: { isSubmitting }, reset } = useForm();
  const [totalCamposVisiveis, setTotalCamposVisiveis] = useState(0);

  // Calcula quantos campos são visíveis para este trigger (entrada/saida/meio)
  useEffect(() => {
    if (isOpen && trigger) {
      const total = formularios.reduce((acc, form) => {
        const camposDoForm = form.campos.filter(c => 
          (c.momento_preenchimento || []).includes(trigger as MomentoEnum)
        ).length;
        return acc + camposDoForm;
      }, 0);

      setTotalCamposVisiveis(total);

      // Se não houver campos para preencher, dispensa o modal automaticamente
      if (total === 0) {
        toast.info("Nenhum formulário adicional necessário para este ponto.");
        onFormSubmitSuccess([]); 
      }
    }
  }, [isOpen, trigger, formularios, onFormSubmitSuccess]);

  const onFormularioSubmit = async (data: any) => {
    // Transforma os dados do hook-form no payload esperado pela API
    const respostasPayload = Object.keys(data)
      .filter(key => data[key] !== undefined && data[key] !== null) 
      .map(key => ({
        campo_id: parseInt(key.replace('campo_', '')),
        // Se for booleano converte para string 'sim'/'nao', se for arquivo mantém o File, caso contrário valor direto
        resposta: typeof data[key] === 'boolean' ? (data[key] ? 'sim' : 'nao') : data[key]
      }));

    const payload: RespostaFormularioPayload = {
      dia_trabalho_id: diariaId,
      respostas: respostasPayload
    };

    try {
      const novasRespostas = await submitRespostasFormulario(payload); 
      toast.success(`Formulário enviado com sucesso!`);
      reset(); 
      onFormSubmitSuccess(novasRespostas);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao enviar respostas. Tente novamente.");
    }
  };

  // Define títulos e se o modal pode ser fechado sem salvar
  const isCancelable = trigger === 'meio';
  const modalTitle = trigger === 'entrada' ? '📝 Check-in Obrigatório' : (trigger === 'saida' ? '📝 Check-out Obrigatório' : '📝 Formulário Extra');
  const modalDesc = `Responda as perguntas abaixo para ${trigger === 'meio' ? 'salvar as informações' : 'liberar o registro do seu ponto'}.`;

  // Impede fechamento se não for cancelável
  const handleOpenChange = (open: boolean) => {
    if (!open && isCancelable) {
      onClose();
    }
  };

  if (totalCamposVisiveis === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {/* MOBILE UX: 
         - w-full h-full: Ocupa a tela toda no celular.
         - sm:h-auto sm:max-w-2xl: Volta a ser modal normal em tablets/desktop.
         - flex flex-col: Garante que o footer fique fixo embaixo se necessário.
      */}
      <DialogContent className="w-full h-full sm:h-auto sm:max-w-2xl sm:rounded-lg rounded-none max-h-screen overflow-hidden bg-gray-50 p-0 flex flex-col outline-none border-0 sm:border">
        
        {/* Header Fixo */}
        <div className="p-6 bg-white border-b border-gray-100 shrink-0">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl text-[#e30613]">{modalTitle}</DialogTitle>
            <DialogDescription className="text-gray-500 mt-1">{modalDesc}</DialogDescription>
          </DialogHeader>
        </div>

        {/* Área de Scroll do Formulário */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {formularios.length > 0 ? (
            <form id="dynamic-form" onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6">
              
              {formularios.map(form => {
                const camposVisiveis = form.campos.filter(campo => {
                  return (campo.momento_preenchimento || []).includes(trigger! as MomentoEnum);
                });

                if (camposVisiveis.length === 0) return null;

                return (
                  <div key={form.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-5">
                    <h3 className="font-bold text-gray-800 border-b pb-2">{form.tipo_evento?.nome}</h3>
                    
                    {camposVisiveis.map(campo => (
                      <Controller
                        key={campo.id}
                        name={`campo_${campo.id}`}
                        control={control}
                        defaultValue={campo.tipo_campo === TipoCampoEnum.Booleano ? false : ""}
                        render={({ field }) => {
                          
                          // Estilos globais para inputs Mobile-Friendly (Touch Targets maiores)
                          const inputBaseClass = "h-12 bg-gray-50 border-gray-200 focus:bg-white transition-colors text-base";
                          const labelClass = "text-sm font-semibold text-gray-700 mb-1.5 block";

                          switch (campo.tipo_campo) {
                            case TipoCampoEnum.Texto:
                              return (
                                <div className="space-y-1">
                                  <Label htmlFor={field.name} className={labelClass}>{campo.label}{campo.obrigatorio && '*'}</Label>
                                  <Textarea 
                                    id={field.name} 
                                    {...field}
                                    className="min-h-[100px] bg-gray-50 text-base resize-none"
                                  />
                                </div>
                              );
                            case TipoCampoEnum.Numero:
                              return (
                                <div className="space-y-1">
                                  <Label htmlFor={field.name} className={labelClass}>{campo.label}{campo.obrigatorio && '*'}</Label>
                                  <Input
                                    label={null} id={field.name}
                                    type="number"
                                    {...field}
                                    className={inputBaseClass}
                                    onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                                    value={field.value ?? ''}                                  />
                                </div>
                              );
                            case TipoCampoEnum.Email:
                              return (
                                <div className="space-y-1">
                                  <Label htmlFor={field.name} className={labelClass}>{campo.label}{campo.obrigatorio && '*'}</Label>
                                  <Input
                                    label={null} id={field.name}
                                    type="email"
                                    {...field}
                                    className={inputBaseClass}                                  />
                                </div>
                              );
                            case TipoCampoEnum.Data:
                              return (
                                <div className="space-y-1">
                                  <Label htmlFor={field.name} className={labelClass}>{campo.label}{campo.obrigatorio && '*'}</Label>
                                  <Input
                                    label={null} id={field.name}
                                    type="date"
                                    {...field}
                                    className={inputBaseClass}                                  />
                                </div>
                              );
                            case TipoCampoEnum.Booleano:
                              return (
                                <div className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50 mt-2">
                                  <Checkbox
                                    id={field.name}
                                    checked={!!field.value}
                                    onCheckedChange={field.onChange}
                                    className="w-6 h-6 data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]"
                                  />
                                  <Label htmlFor={field.name} className="font-medium text-gray-800 text-base">
                                    {campo.label}{campo.obrigatorio && '*'}
                                  </Label>
                                </div>
                              );
    
                            case TipoCampoEnum.Selecao:
                              return (
                                <div className="space-y-1">
                                  <Label htmlFor={field.name} className={labelClass}>{campo.label}{campo.obrigatorio && '*'}</Label>
                                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                                    <SelectTrigger id={field.name} className={inputBaseClass}>
                                      <SelectValue placeholder="Toque para selecionar..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="">Selecione...</SelectItem>
                                      {campo.opcoes?.map(opcao => (
                                        <SelectItem key={opcao} value={opcao} className="py-3 text-base">
                                          {opcao}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              );
                            
                            // --- LÓGICA DE UPLOAD CORRIGIDA E OTIMIZADA PARA MOBILE ---
                            case TipoCampoEnum.Arquivo:
                              return (
                                <div className="space-y-2">
                                  <Label htmlFor={field.name} className={labelClass}>{campo.label}{campo.obrigatorio && '*'}</Label>
                                  
                                  {!field.value ? (
                                    <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 active:bg-gray-200 transition-colors">
                                      <div className="flex flex-col items-center justify-center pt-2 pb-3">
                                        <Camera className="w-8 h-8 text-gray-400 mb-2" />
                                        <p className="text-sm text-gray-500 font-semibold">Toque para tirar foto ou enviar</p>
                                        <p className="text-xs text-gray-400 mt-1">PDF ou Imagem (Máx 5MB)</p>
                                      </div>
                                      <Input
                                        id={field.name}
                                        type="file"
                                        accept="image/*,application/pdf"
                                        className="hidden"
                                        // Armazena o objeto File real
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          field.onChange(file || null);
                                        } }
                                        name={field.name}
                                        ref={field.ref} label={null}                                      />
                                    </label>
                                  ) : (
                                    // Estado quando arquivo já foi selecionado
                                    <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-100 rounded-lg">
                                      <div className="flex items-center gap-3 overflow-hidden">
                                        <div className="bg-white p-2 rounded shadow-sm">
                                            <FileIcon className="w-5 h-5 text-blue-600 shrink-0" />
                                        </div>
                                        <span className="truncate text-sm font-medium text-blue-900">
                                            {field.value instanceof File ? field.value.name : 'Arquivo selecionado'}
                                        </span>
                                      </div>
                                      <button 
                                        type="button" 
                                        onClick={() => field.onChange(null)} 
                                        className="p-2 bg-white rounded-full text-gray-400 hover:text-red-500 shadow-sm border border-gray-100"
                                        title="Remover arquivo"
                                      >
                                        <X className="w-5 h-5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );

                            default:
                              return (
                                <div className="space-y-1">
                                   <Label htmlFor={field.name} className={labelClass}>{campo.label}</Label>
                                   <Input label={null} id={field.name} type="text" {...field} className={inputBaseClass} />
                                </div>
                              );
                          }
                        }}
                      />
                    ))}
                  </div>
                );
              })}
            </form>
          ) : (
            <p className="text-gray-600 py-4 text-center">Nenhum formulário associado.</p>
          )}
        </div>
        
        {/* Sticky Footer para Mobile - Sempre visível acima do teclado/navegação */}
        <div className="p-4 bg-white border-t border-gray-200 shrink-0 pb-safe">
            <div className="flex gap-3">
                {isCancelable && (
                    <Button 
                        type="button" 
                        variant="outline" 
                        onClick={onClose} 
                        disabled={isSubmitting} 
                        className="flex-1 h-12 text-base font-semibold border-gray-300"
                    >
                        Cancelar
                    </Button>
                )}
                <LoadingButton
                    form="dynamic-form"
                    type="submit"
                    isLoading={isSubmitting}
                    className={cn(
                        "h-12 text-base font-bold bg-[#e30613] hover:bg-[#c40510] text-white shadow-md transition-all active:scale-[0.98]",
                        !isCancelable ? "w-full" : "flex-[2]"
                    )}
                >
                    Salvar Respostas
                </LoadingButton>
            </div>
        </div>

      </DialogContent>
    </Dialog>
  );
};

export default FormularioObrigatorioModal;