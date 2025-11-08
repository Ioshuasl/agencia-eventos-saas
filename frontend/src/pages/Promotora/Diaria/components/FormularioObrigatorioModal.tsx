import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
// --- (1) ADICIONADO useEffect e useMemo ---
import { useEffect, useMemo } from 'react'; 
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
// --- (2) ADICIONADO Enum de Momento ---
import { MomentoPreenchimentoEnum } from '@/enum/MomentoPreenchimentoEnum'; 
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';

// A interface FormularioComCampos agora usa a definição de CampoFormularioInterface
// que já atualizamos para incluir 'momento_preenchimento'
interface FormularioComCampos extends FormularioInterface {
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

  // --- (3) LÓGICA DE FILTRAGEM ---
  // Filtra os formulários E os campos internos baseado no trigger ('entrada' ou 'saida')
  const formulariosFiltrados = useMemo(() => {
    if (!trigger) return []; // Se não há trigger, não mostra nada

    return formularios
      .map(form => {
        // Filtra os campos que batem com o trigger (ou são 'ambos')
        const camposFiltrados = form.campos.filter(campo =>
          campo.momento_preenchimento === trigger ||
          campo.momento_preenchimento === MomentoPreenchimentoEnum.AMBOS
        );
        // Retorna o formulário apenas com os campos filtrados
        return { ...form, campos: camposFiltrados };
      })
      // Filtra formulários que ficaram sem campos após a filtragem
      .filter(form => form.campos.length > 0);

  }, [formularios, trigger]); // Recalcula se os formulários ou o trigger mudarem

  // Conta o total de campos que *realmente* serão mostrados
  const totalCamposFiltrados = formulariosFiltrados.reduce((acc, form) => acc + form.campos.length, 0);

  // --- (4) LÓGICA PARA "PULAR" O MODAL ---
  // Se o modal for aberto (isOpen) mas não houver campos para este trigger,
  // chama o 'onSuccess' imediatamente e fecha o modal.
  useEffect(() => {
    if (isOpen && totalCamposFiltrados === 0) {
      // (Envia array vazio pois nenhuma *nova* resposta foi criada)
      onFormSubmitSuccess([]); 
    }
  }, [isOpen, totalCamposFiltrados, onFormSubmitSuccess]);
  
  // --- (5) LÓGICA DE SUBMISSÃO (Inalterada) ---
  const onFormularioSubmit = async (data: any) => {
    // ... (lógica de submissão mantida)
    const respostasPayload = Object.keys(data).map(key => ({
      campo_id: parseInt(key.replace('campo_', '')),
      resposta: data[key]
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

  // --- (6) CONTROLE DE RENDERIZAÇÃO ---
  // Não renderiza o modal se ele não estiver aberto OU
  // se ele estiver prestes a "pular" (quando não há campos)
  if (!isOpen || totalCamposFiltrados === 0) {
    return null;
  }

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {/* --- (7) RENDERIZAÇÃO FILTRADA --- */}
        <form onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6 py-4">
          
          {/* Mapeia os formulários JÁ FILTRADOS */}
          {formulariosFiltrados.map(form => (
            <div key={form.id} className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">{form.titulo}</h3>
              
              {/* Mapeia os campos JÁ FILTRADOS */}
              {form.campos.map(campo => (
                <Controller
                    key={campo.id}
                    name={`campo_${campo.id}`}
                    control={control}
                    // Define o valor padrão para 'false' se for booleano, senão string vazia
                    defaultValue={campo.tipo_campo === TipoCampoEnum.Booleano ? false : ""}
                    render={({ field }) => {
                      // Usamos um switch para renderizar o campo correto
                      switch (campo.tipo_campo) {
                        
                        case TipoCampoEnum.Texto:
                          return (
                            <div className="space-y-2">
                              <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                              <Textarea 
                                id={field.name} 
                                {...field} 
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
                              // Converte a string de volta para número ou nulo
                              onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                              value={field.value || ''}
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

                        // --- CAMPO ADICIONADO ---
                        case TipoCampoEnum.Data:
                          return (
                            <Input
                              id={field.name}
                              label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                              type="date"
                              {...field}
                            />
                          );

                        // --- CAMPO ADICIONADO ---
                        case TipoCampoEnum.Booleano:
                          return (
                            <div className="flex items-center space-x-2 pt-2">
                              {/* Usamos um input 'checkbox' nativo.
                                O Controller do react-hook-form gerencia 'checked' em vez de 'value'.
                              */}
                              <input
                                type="checkbox"
                                id={field.name}
                                checked={!!field.value} // Garante que o valor é booleano
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                name={field.name}
                                ref={field.ref}
                                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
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
                              <select
                                id={field.name}
                                {...field}
                                // Estilização básica para se parecer com os outros inputs
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 py-2 px-3"
                              >
                                <option value="">Selecione uma opção...</option>
                                {/* Puxa as opções do campo (definidas no admin) */}
                                {campo.opcoes?.map(opcao => (
                                  <option key={opcao} value={opcao}>
                                    {opcao}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        
                        // --- CAMPO ADICIONADO ---
                        case TipoCampoEnum.Arquivo:
                          return (
                            <div className="space-y-2">
                              <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                              <Input
                                id={field.name}
                                type="file"
                                // O 'value' é omitido de propósito (controlado pelo browser)
                                // O 'onChange' é customizado para extrair o nome do arquivo
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    field.onChange(e.target.files[0].name); // Salva o NOME do arquivo
                                  } else {
                                    field.onChange("");
                                  }
                                } }
                                onBlur={field.onBlur}
                                name={field.name}
                                ref={field.ref} label={''}                              />
                              <p className="text-xs text-gray-500">
                                Atenção: Apenas o nome do arquivo será enviado.
                              </p>
                            </div>
                          );

                        // Fallback para qualquer outro tipo (como 'texto' simples)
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
          ))}
          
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
        
      </DialogContent>
    </Dialog>
  );
};

export default FormularioObrigatorioModal;