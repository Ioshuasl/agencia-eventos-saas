import { useState, type ChangeEvent } from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form'; // Importe SubmitHandler
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { Plus, UploadCloud, X } from 'lucide-react';

import { createAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import { ajusteDiariaSchema, type AjusteDiariaFormData } from '@/schemas/AjusteDiariaSchema';

import { LoadingButton } from '@/components/ui/LoadingButton';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';

interface AjusteFormProps { 
  diaTrabalhoId: number; 
  onAjusteSubmit: () => void; 
}

const AjusteDiariaForm: React.FC<AjusteFormProps> = ({ diaTrabalhoId, onAjusteSubmit }) => {
  const [comprovante, setComprovante] = useState<File | null>(null);
  
  const { 
    register, 
    handleSubmit, 
    formState: { errors, isSubmitting }, 
    reset, 
    control, 
    watch, 
    setValue 
  } = useForm<AjusteDiariaFormData>({
    // CORREÇÃO 1: Adicionamos 'as any' no resolver. 
    // Isso resolve o conflito entre o tipo de entrada (string/unknown) e saída (number) do z.coerce.
    resolver: zodResolver(ajusteDiariaSchema) as any,
    defaultValues: { 
      tipo: AjusteDiariaTipoEnum.GASTO_EXTRA, 
      descricao: "", 
      // O react-hook-form prefere undefined ou string vazia para inputs numéricos não preenchidos
      valor: undefined 
    }
  });

  const tipoSelecionado = watch('tipo');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("O arquivo deve ter no máximo 5MB.");
        return;
      }
      setComprovante(file);
      // Atualiza o valor para validação, forçando o tipo para evitar erro de TS
      setValue('comprovante', file as any, { shouldValidate: true });
    }
  };

  const handleRemoveFile = () => {
    setComprovante(null);
    setValue('comprovante', undefined, { shouldValidate: true });
  };

  // CORREÇÃO 2: Tipagem explícita do handler
  const onSubmit: SubmitHandler<AjusteDiariaFormData> = async (data) => {
    try {
      if (data.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && !comprovante) {
        toast.error("É obrigatório anexar a foto do comprovante para gastos extras.");
        return;
      }

      await createAjuste(diaTrabalhoId, { 
        ...data, 
        comprovante: comprovante || undefined 
      });
      
      toast.success("Lançamento realizado com sucesso!");
      reset();
      setComprovante(null);
      onAjusteSubmit(); 

    } catch (err: any) {
      const errorMsg = err.response?.data?.message || "Erro ao salvar ajuste.";
      toast.error(errorMsg);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-800">Lançar Novo Ajuste</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-700 mb-1 block">Tipo de Ajuste</label>
            <Controller 
              name="tipo" 
              control={control} 
              render={({ field }) => (
                <Select 
                  onValueChange={(val) => { 
                    field.onChange(val as AjusteDiariaTipoEnum); 
                    if (val === AjusteDiariaTipoEnum.DESCONTO) {
                        setComprovante(null);
                    }
                  }} 
                  value={field.value}
                >
                  <SelectTrigger className="bg-white w-full">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={AjusteDiariaTipoEnum.GASTO_EXTRA}>
                      Gasto Extra (Requer Comprovante)
                    </SelectItem>
                    <SelectItem value={AjusteDiariaTipoEnum.DESCONTO}>
                      Desconto (Adiantamento/Penalidade)
                    </SelectItem>
                  </SelectContent>
                </Select>
            )} />
        </div>

        <div className="md:col-span-2">
            <Input 
              label="Descrição" 
              placeholder="Ex: Almoço, Uber..." 
              error={errors.descricao?.message} 
              {...register('descricao')} 
            />
        </div>
        
        <div>
            <Input 
              label="Valor (R$)" 
              type="number" 
              step="0.01" 
              placeholder="0.00" 
              error={errors.valor?.message} 
              {...register('valor')} 
            />
        </div>

        {tipoSelecionado === AjusteDiariaTipoEnum.GASTO_EXTRA && (
            <div className="flex flex-col justify-end">
                <label className="text-sm font-medium text-gray-700 mb-1 block">Foto do Comprovante *</label>
                
                {!comprovante ? (
                    <Button type="button" variant="outline" className="w-full border-dashed text-gray-600 hover:bg-gray-50" asChild>
                        <label className="cursor-pointer flex items-center justify-center h-10">
                            <UploadCloud className="w-4 h-4 mr-2" /> Anexar Nota
                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                        </label>
                    </Button>
                ) : (
                    <div className="flex items-center justify-between p-2 bg-green-50 border border-green-200 rounded text-sm text-green-800 h-10">
                        <span className="truncate max-w-[150px]" title={comprovante.name}>{comprovante.name}</span>
                        <button type="button" onClick={handleRemoveFile} className="text-red-500 hover:text-red-700 p-1"><X className="w-4 h-4" /></button>
                    </div>
                )}
                {/* Exibe mensagem de erro customizada se houver */}
                {errors.comprovante && <p className="text-xs text-red-500 mt-1">Erro no arquivo</p>}
            </div>
        )}
      </div>

      <LoadingButton type="submit" isLoading={isSubmitting} className="w-full bg-[#e30613] hover:bg-[#e30613]/90 text-white mt-4">
        <Plus className="w-4 h-4 mr-2" /> Adicionar Lançamento
      </LoadingButton>
    </form>
  );
};

export default AjusteDiariaForm;