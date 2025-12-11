import { useState, type ChangeEvent } from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { Plus, UploadCloud, X, Receipt, TrendingDown } from 'lucide-react';

import { createAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import { ajusteDiariaSchema, type AjusteDiariaFormData } from '@/schemas/AjusteDiariaSchema';

import { LoadingButton } from '@/components/ui/LoadingButton';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { MaskedInput } from '@/components/ui/MaskedInput';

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
    resolver: zodResolver(ajusteDiariaSchema) as any,
    defaultValues: { 
      tipo: AjusteDiariaTipoEnum.GASTO_EXTRA, 
      descricao: "", 
      valor: undefined 
    }
  });

  const tipoSelecionado = watch('tipo');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) return toast.error("Máximo 5MB.");
      setComprovante(file);
      setValue('comprovante', file as any, { shouldValidate: true });
    }
  };

  const handleRemoveFile = () => {
    setComprovante(null);
    setValue('comprovante', undefined, { shouldValidate: true });
  };

  const onSubmit: SubmitHandler<AjusteDiariaFormData> = async (data) => {
    try {
      if (data.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && !comprovante) {
        toast.error("Anexe a foto do comprovante.");
        return;
      }
      await createAjuste(diaTrabalhoId, { ...data, comprovante: comprovante || undefined });
      toast.success("Lançamento salvo!");
      reset();
      setComprovante(null);
      onAjusteSubmit(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao salvar.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-4 bg-white rounded-xl shadow-sm border border-gray-100">
      
      {/* MOBILE UX: Segmented Control em vez de Select Dropdown */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-lg">
        <Controller
          name="tipo"
          control={control}
          render={({ field }) => (
            <>
              <button
                type="button"
                onClick={() => { field.onChange(AjusteDiariaTipoEnum.GASTO_EXTRA); }}
                className={cn(
                  "flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-md transition-all",
                  field.value === AjusteDiariaTipoEnum.GASTO_EXTRA 
                    ? "bg-white text-gray-900 shadow-sm ring-1 ring-black/5" 
                    : "text-gray-500 hover:text-gray-700"
                )}
              >
                <Receipt className="w-4 h-4" /> Gasto Extra
              </button>
              <button
                type="button"
                onClick={() => { field.onChange(AjusteDiariaTipoEnum.DESCONTO); setComprovante(null); }}
                className={cn(
                  "flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-md transition-all",
                  field.value === AjusteDiariaTipoEnum.DESCONTO 
                    ? "bg-white text-red-600 shadow-sm ring-1 ring-black/5" 
                    : "text-gray-500 hover:text-gray-700"
                )}
              >
                <TrendingDown className="w-4 h-4" /> Desconto
              </button>
            </>
          )}
        />
      </div>

      <div className="space-y-4">
        <Input 
          label="Descrição do Lançamento" 
          placeholder={
            tipoSelecionado === AjusteDiariaTipoEnum.GASTO_EXTRA 
              ? "Ex: Gasto extra de compra de material" 
              : "Ex: Adiantamento"
          }
          error={errors.descricao?.message} 
          {...register('descricao')} 
          className="h-12" // Touch target maior
        />
        
        <Controller
            name="valor"
            control={control}
            render={({ field: { onChange, value, ...restField } }) => (
                <MaskedInput
                    label="Valor (R$)"
                    {...restField}
                    value={value ? String(value) : ""} // Garante string para o input
                    mask={Number}
                    scale={2}
                    thousandsSeparator="."
                    padFractionalZeros={true}
                    normalizeZeros={true}
                    radix=","
                    mapToRadix={['.']} // Permite digitar ponto e virar vírgula
                    placeholder="0,00"
                    className="h-12 font-mono text-lg"
                    error={errors.valor?.message}
                    onAccept={(mask: any) => {
                        onChange(mask.typedValue); // Passa o número real para o React Hook Form
                    }}
                />
            )}
        />

        {tipoSelecionado === AjusteDiariaTipoEnum.GASTO_EXTRA && (
          <div className="space-y-2">
            <span className="text-sm font-medium text-gray-700">Comprovante *</span>
            {!comprovante ? (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 active:scale-[0.99] transition-all">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500 font-medium">Toque para fotografar</p>
                </div>
                <input type="file" className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
              </label>
            ) : (
              <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-xl">
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="bg-white p-2 rounded-lg border border-green-100">
                        <Receipt className="w-5 h-5 text-green-600"/>
                    </div>
                    <span className="text-sm font-medium text-green-900 truncate">{comprovante.name}</span>
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={handleRemoveFile} className="text-red-500 hover:bg-red-50">
                  <X className="w-5 h-5" />
                </Button>
              </div>
            )}
            {errors.comprovante && <p className="text-xs text-red-500 font-medium">Foto obrigatória.</p>}
          </div>
        )}
      </div>

      <LoadingButton type="submit" isLoading={isSubmitting} className="w-full h-12 text-base bg-[#e30613] hover:bg-[#e30613]/90 text-white rounded-xl shadow-md">
        <Plus className="w-5 h-5 mr-2" /> Salvar Lançamento
      </LoadingButton>
    </form>
  );
};

export default AjusteDiariaForm;