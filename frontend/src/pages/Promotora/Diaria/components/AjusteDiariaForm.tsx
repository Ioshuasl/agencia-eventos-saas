import { useState, type ChangeEvent } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
import { 
  Plus, 
  X, 
  Receipt, 
  TrendingDown, 
  Loader2, 
  Wallet,
  Camera
} from 'lucide-react';
import { createAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import { cn } from '@/lib/utils';

interface AjusteFormProps {
  diaTrabalhoId: number;
  onAjusteSubmit: () => void;
}

type FormData = {
  descricao: string;
  valor: string;
};

// Formata para visualização: 1234 -> R$ 12,34
const formatCurrency = (value: string) => {
  if (!value) return "";
  const onlyDigits = value.replace(/\D/g, "");
  if (onlyDigits === "") return "";
  const number = Number(onlyDigits) / 100;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2
  }).format(number);
};

// Converte de volta para número: R$ 12,34 -> 12.34
const parseCurrencyToNumber = (value: string) => {
  if (!value) return 0;
  const onlyDigits = value.replace(/\D/g, "");
  return Number(onlyDigits) / 100;
};

const AjusteDiariaForm: React.FC<AjusteFormProps> = ({ diaTrabalhoId, onAjusteSubmit }) => {
  const [comprovante, setComprovante] = useState<File | null>(null);
  const [tipo, setTipo] = useState<AjusteDiariaTipoEnum>(AjusteDiariaTipoEnum.GASTO_EXTRA);
  
  const { register, handleSubmit, control, reset, formState: { isSubmitting, errors } } = useForm<FormData>({
    defaultValues: { descricao: '', valor: '' }
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) return toast.error("O arquivo deve ter no máximo 5MB.");
      setComprovante(file);
    }
  };

  const onSubmit = async (data: FormData) => {
    if (tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && !comprovante) {
      return toast.warning("É obrigatório anexar a foto do comprovante.");
    }

    const valorNumerico = parseCurrencyToNumber(data.valor);
    if (valorNumerico <= 0) return toast.warning("O valor deve ser maior que zero.");

    try {
      await createAjuste(diaTrabalhoId, {
        tipo,
        descricao: data.descricao,
        valor: valorNumerico,
        comprovante: comprovante || undefined
      });
      
      toast.success("Lançamento adicionado com sucesso!");
      reset({ descricao: '', valor: '' }); 
      setComprovante(null);
      onAjusteSubmit(); // Atualiza a lista pai
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao salvar lançamento.");
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* HEADER / TABS */}
      <div className="p-1 bg-gray-50 border-b border-gray-100 flex gap-1">
        <button
          type="button"
          onClick={() => setTipo(AjusteDiariaTipoEnum.GASTO_EXTRA)}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all duration-300",
            tipo === AjusteDiariaTipoEnum.GASTO_EXTRA 
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-200" 
              : "text-gray-500 hover:bg-gray-100"
          )}
        >
          <Receipt className="w-4 h-4" /> Gasto Extra
        </button>
        <button
          type="button"
          onClick={() => { setTipo(AjusteDiariaTipoEnum.DESCONTO); setComprovante(null); }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all duration-300",
            tipo === AjusteDiariaTipoEnum.DESCONTO 
              ? "bg-rose-500 text-white shadow-md shadow-rose-200" 
              : "text-gray-500 hover:bg-gray-100"
          )}
        >
          <TrendingDown className="w-4 h-4" /> Desconto
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
        
        {/* INPUT DE VALOR (HERO) */}
        <div>
          <label className={cn("block text-xs font-bold uppercase tracking-wide mb-2 transition-colors", 
            tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? "text-emerald-600" : "text-rose-600"
          )}>
            Valor do {tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? 'Gasto' : 'Desconto'}
          </label>
          <div className="relative group">
            <div className={cn("absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full transition-colors", 
               tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
            )}>
              <Wallet className="w-5 h-5" />
            </div>
            <Controller
              name="valor"
              control={control}
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <input 
                  type="text"
                  inputMode="numeric"
                  placeholder="R$ 0,00"
                  value={value}
                  onChange={(e) => onChange(formatCurrency(e.target.value))}
                  className={cn(
                    "w-full h-16 pl-16 pr-4 rounded-2xl border-2 text-2xl font-bold outline-none transition-all placeholder:text-gray-300",
                    "focus:bg-white bg-gray-50",
                    tipo === AjusteDiariaTipoEnum.GASTO_EXTRA 
                      ? "border-transparent focus:border-emerald-500 text-emerald-900" 
                      : "border-transparent focus:border-rose-500 text-rose-900"
                  )}
                />
              )}
            />
          </div>
          {errors.valor && <p className="text-xs text-rose-500 mt-1 font-medium ml-1">Informe o valor.</p>}
        </div>

        {/* DESCRIÇÃO */}
        <div>
          <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 ml-1">Descrição</label>
          <input 
            {...register('descricao', { required: true })}
            placeholder={tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? "Ex: Compra de material, ..." : "Ex: Adiantamento, ..."}
            className="w-full h-12 px-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-gray-400 outline-none transition-all"
          />
          {errors.descricao && <p className="text-xs text-rose-500 mt-1 font-medium ml-1">Informe a descrição.</p>}
        </div>

        {/* UPLOAD (Apenas Gasto Extra) */}
        {tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-300">
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1.5 ml-1">Comprovante</label>
            
            {!comprovante ? (
              <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer bg-gray-50 active:bg-emerald-50 active:border-emerald-300 transition-all group hover:bg-gray-100">
                <div className="bg-white p-3 rounded-full shadow-sm mb-2 group-hover:scale-110 transition-transform">
                  <Camera className="w-6 h-6 text-gray-400 group-hover:text-emerald-500" />
                </div>
                <span className="text-xs font-bold text-gray-500 group-hover:text-emerald-600">Tirar foto do recibo</span>
                <input type="file" className="hidden" onChange={handleFileChange} />
              </label>
            ) : (
              <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-100 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="bg-white p-2 rounded-xl text-emerald-600 border border-emerald-100 shadow-sm">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">Arquivo Anexado</span>
                    <span className="text-sm text-emerald-600 truncate">{comprovante.name}</span>
                  </div>
                </div>
                <button 
                  type="button" 
                  onClick={() => setComprovante(null)} 
                  className="p-2 bg-white text-rose-500 rounded-xl hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-all shadow-sm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* BOTÃO DE SALVAR */}
        <button 
          type="submit" 
          disabled={isSubmitting}
          className={cn(
            "w-full h-14 font-bold text-white rounded-2xl flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] disabled:opacity-70 disabled:scale-100 transition-all text-lg",
            tipo === AjusteDiariaTipoEnum.GASTO_EXTRA 
              ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200" 
              : "bg-rose-500 hover:bg-rose-600 shadow-rose-200"
          )}
        >
          {isSubmitting ? (
            <Loader2 className="animate-spin w-6 h-6"/>
          ) : (
            <>
              <Plus className="w-6 h-6" /> 
              {tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? "Registrar Gasto Extra" : "Registrar Desconto"}
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default AjusteDiariaForm;