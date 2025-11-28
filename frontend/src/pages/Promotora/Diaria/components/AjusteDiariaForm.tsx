import { createAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import { ajusteDiariaSchema, type AjusteDiariaFormData } from '@/schemas/AjusteDiariaSchema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Input } from '@/components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'react-toastify';
import { Plus } from 'lucide-react';

interface AjusteFormProps { diaTrabalhoId: number; onAjusteSubmit: () => void; }
const AjusteDiariaForm: React.FC<AjusteFormProps> = ({ diaTrabalhoId, onAjusteSubmit }) => {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm({
    resolver: zodResolver(ajusteDiariaSchema),
    defaultValues: { tipo: AjusteDiariaTipoEnum.GASTO_EXTRA, descricao: "", valor: undefined }
  });

  const onSubmit = async (data: AjusteDiariaFormData) => {
    try {
      await createAjuste(diaTrabalhoId, data);
      toast.success("Gasto/Ajuste lançado com sucesso!");
      reset();
      onAjusteSubmit(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao salvar ajuste.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 bg-gray-50 rounded-lg border">
      <h3 className="text-lg font-semibold">Lançar Novo Ajuste</h3>
      <Controller name="tipo" control={control} render={({ field }) => (
        <Select onValueChange={field.onChange} defaultValue={field.value}>
          <SelectTrigger><SelectValue placeholder="Tipo de ajuste" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={AjusteDiariaTipoEnum.GASTO_EXTRA}>Gasto Extra (Ex: Compra Extra de material - copos, insumos, etc)</SelectItem>
            <SelectItem value={AjusteDiariaTipoEnum.DESCONTO}>Desconto (Ex: Adiantamento)</SelectItem>
          </SelectContent>
        </Select>
      )} />
      <Input label="Descrição" placeholder="Ex: Almoço" error={errors.descricao?.message} {...register('descricao')} />
      <Input label="Valor (R$)" type="number" step="0.01" placeholder="15.50" error={errors.valor?.message} {...register('valor')} />
      <LoadingButton type="submit" isLoading={isSubmitting} className="w-full">
        <Plus className="w-4 h-4 mr-2" /> Adicionar Lançamento
      </LoadingButton>
    </form>
  );
};

export default AjusteDiariaForm