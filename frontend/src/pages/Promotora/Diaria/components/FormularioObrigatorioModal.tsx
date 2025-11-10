import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
import { 
  submitRespostasFormulario, 
  type RespostaFormularioPayload 
} from '@/api/Formulario/respostaFormularioService';
import { LoadingButton } from '@/components/ui/LoadingButton';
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
// --- (1) NOVOS IMPORTS DE UI ---
import { Checkbox } from '@/components/ui/checkbox'; 
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// ------------------------------
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
// --- (2) IMPORT DO NOVO ENUM ---
import { MomentoPreenchimentoEnum } from '@/enum/MomentoPreenchimentoEnum';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';

interface FormularioComCampos extends FormularioInterface {
  // A 'CampoFormularioInterface' já foi atualizada
  // para incluir 'momento_preenchimento'
  campos: CampoFormularioInterface[];
}
type FormTriggerContext = 'entrada' | 'saida' | null;

interface FormularioObrigatorioModalProps {
  isOpen: boolean;
  trigger: FormTriggerContext;
  diariaId: number;
  formularios: FormularioComCampos[];
  onFormSubmitSuccess: (novasRespostas: RespostaFormularioInterface[]) => void;
}

const FormularioObrigatorioModal: React.FC<FormularioObrigatorioModalProps> = ({
  isOpen, trigger, diariaId, formularios, onFormSubmitSuccess
}) => {
  const { control, handleSubmit, formState: { isSubmitting }, reset } = useForm();
  
  // --- (3) ESTADO PARA CAMPOS FILTRADOS ---
  // Guarda o número total de campos que devem ser exibidos
  const [totalCamposVisiveis, setTotalCamposVisiveis] = useState(0);
  // ----------------------------------------

  // --- (4) EFEITO PARA FILTRAR E PULAR O MODAL ---
  useEffect(() => {
    // Roda apenas quando o modal for aberto
    if (isOpen && trigger) {
      // Calcula o número total de campos visíveis
      const total = formularios.reduce((acc, form) => {
        const camposDoForm = form.campos.filter(c => 
          c.momento_preenchimento === trigger || 
          c.momento_preenchimento === MomentoPreenchimentoEnum.AMBOS
        ).length;
        return acc + camposDoForm;
      }, 0);

      setTotalCamposVisiveis(total);

      // Se não houver campos para este momento,
      // fecha o modal e continua o fluxo.
      if (total === 0) {
        toast.info("Nenhum formulário adicional necessário para este ponto.");
        onFormSubmitSuccess([]); // Envia sucesso com array vazio
      }
    }
  }, [isOpen, trigger, formularios, onFormSubmitSuccess]);
  // -----------------------------------------------

  const onFormularioSubmit = async (data: any) => {
    // Filtra apenas os campos que foram realmente renderizados
    const respostasPayload = Object.keys(data)
      .filter(key => data[key] !== undefined) // Garante que o campo estava no form
      .map(key => ({
        campo_id: parseInt(key.replace('campo_', '')),
        // Converte booleano para string 'sim'/'nao' se necessário, ou mantém o valor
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

  const title = trigger === 'entrada' ? 'Formulário de Entrada' : 'Formulário de Saída';
  const description = `Preenchimento obrigatório para registrar o ponto de ${trigger}.`;

  // --- (5) NÃO RENDERIZA O MODAL SE NÃO HÁ CAMPOS ---
  if (totalCamposVisiveis === 0) {
    return null;
  }
  // ------------------------------------------------

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {formularios.length > 0 ? (
          <form onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6 py-4">
            
            {/* --- (6) LÓGICA DE RENDERIZAÇÃO ATUALIZADA --- */}
            {formularios.map(form => {
              
              // Filtra os campos deste formulário específico
              const camposVisiveis = form.campos.filter(campo => {
                return (
                  campo.momento_preenchimento === trigger ||
                  campo.momento_preenchimento === MomentoPreenchimentoEnum.AMBOS
                );
              });

              // Se este formulário não tem campos para este momento, pula ele
              if (camposVisiveis.length === 0) return null;

              return (
                <div key={form.id} className="space-y-4 border-b pb-4 last:border-b-0">
                  <h3 className="text-lg font-semibold text-gray-800">{form.titulo}</h3>
                  
                  {camposVisiveis.map(campo => (
                    <Controller
                      key={campo.id}
                      name={`campo_${campo.id}`}
                      control={control}
                      defaultValue={campo.tipo_campo === TipoCampoEnum.Booleano ? false : ""}
                      render={({ field }) => {
                        // Switch completo para renderizar todos os 7 tipos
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
                                  // Salva apenas o NOME do arquivo, conforme definido anteriormente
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
            {/* ----------------------------------- */}
            
            <DialogFooter>
              <LoadingButton
                type="submit"
                isLoading={isSubmitting}
                className="w-full"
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