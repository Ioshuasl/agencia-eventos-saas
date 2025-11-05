import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
import { 
  submitRespostasFormulario, 
  type RespostaFormularioPayload 
} from '@/api/Formulario/respostaFormularioService'; //
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Input } from '@/components/ui/Input'; //
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label'; //
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum'; //
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';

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

  const onFormularioSubmit = async (data: any) => {
    const respostasPayload = Object.keys(data).map(key => ({
      campo_id: parseInt(key.replace('campo_', '')),
      resposta: data[key]
    }));

    const payload: RespostaFormularioPayload = {
      dia_trabalho_id: diariaId,
      respostas: respostasPayload
    };

    try {
      // O backend cria um novo conjunto de respostas
      const novasRespostas = await submitRespostasFormulario(payload); 
      toast.success(`Formulário de ${trigger} enviado com sucesso!`);
      reset(); // Limpa o formulário do modal
      onFormSubmitSuccess(novasRespostas); // Envia as novas respostas para a página pai
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao enviar respostas. Tente novamente.");
    }
  };

  const title = trigger === 'entrada' ? 'Formulário de Entrada' : 'Formulário de Saída';
  const description = `Preenchimento obrigatório para registrar o ponto de ${trigger}.`;

  return (
    // 'onOpenChange' é desabilitado para forçar o preenchimento
    <Dialog open={isOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {formularios.length > 0 ? (
          <form onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6 py-4">
            {formularios.map(form => (
              <div key={form.id} className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">{form.titulo}</h3>
                {form.campos.map(campo => (
                  <Controller
                    key={campo.id}
                    name={`campo_${campo.id}`}
                    control={control}
                    defaultValue=""
                    render={({ field }) => (
                      <div>
                        {campo.tipo_campo === TipoCampoEnum.Texto && (
                          <div className="space-y-2">
                            <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                            <Textarea id={field.name} {...field} />
                          </div>
                        )}
                        {(campo.tipo_campo === TipoCampoEnum.Numero || campo.tipo_campo === TipoCampoEnum.Email) && (
                          <Input
                            id={field.name}
                            label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                            type={campo.tipo_campo === TipoCampoEnum.Numero ? 'number' : 'email'}
                            {...field}
                          />
                        )}
                        {/* Adicionar outros tipos de campo (Data, Booleano) se necessário */}
                      </div>
                    )}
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
        ) : (
          <p className="text-gray-600 py-4">Nenhum formulário associado a este tipo de evento.</p>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FormularioObrigatorioModal