import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-toastify';
import { 
  X, 
  Camera, 
  Check, 
  ChevronDown, 
  FileText, 
  Loader2,
  Trash2
} from 'lucide-react';
import { submitRespostasFormulario, type RespostaFormularioPayload } from '@/api/Formulario/respostaFormularioService';
import { cn } from '@/lib/utils';

// Tipos
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { MomentoEnum } from '@/enum/MomentoEnum'; 
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';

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
  const [totalCampos, setTotalCampos] = useState(0);

  // Calcula campos visíveis para este trigger
  useEffect(() => {
    if (isOpen && trigger) {
      const count = formularios.reduce((acc, form) => {
        const camposDoForm = form.campos.filter(c => 
          (c.momento_preenchimento || []).includes(trigger as MomentoEnum)
        ).length;
        return acc + camposDoForm;
      }, 0);

      setTotalCampos(count);

      if (count === 0) {
        onFormSubmitSuccess([]); 
      }
    }
  }, [isOpen, trigger, formularios, onFormSubmitSuccess]);

  const onFormularioSubmit = async (data: any) => {
    // Filtra e formata as respostas
    const respostasPayload = Object.keys(data)
      .filter(key => key.startsWith('campo_') && data[key] !== undefined && data[key] !== null && data[key] !== '') 
      .map(key => ({
        campo_id: parseInt(key.replace('campo_', '')),
        resposta: typeof data[key] === 'boolean' ? (data[key] ? 'sim' : 'nao') : data[key]
      }));

    // Validação básica de obrigatórios é feita pelo HTML/ReactForm, mas garantimos que há dados
    if (respostasPayload.length === 0 && totalCampos > 0) {
        // Se quiser forçar que responda tudo, pode validar aqui, mas deixamos o required do input agir
    }

    const payload: RespostaFormularioPayload = {
      dia_trabalho_id: diariaId,
      respostas: respostasPayload
    };

    try {
      const novasRespostas = await submitRespostasFormulario(payload); 
      toast.success("Respostas salvas com sucesso!");
      reset(); 
      onFormSubmitSuccess(novasRespostas);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao enviar respostas.");
    }
  };

  if (!isOpen || totalCampos === 0) return null;

  const isCancelable = trigger === 'meio';
  const modalTitle = trigger === 'entrada' ? 'Check-in' : (trigger === 'saida' ? 'Relatório Final' : 'Formulário Extra');
  const inputStyle = "w-full h-14 px-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-900 text-base focus:bg-white focus:border-[#e30613] focus:ring-0 outline-none transition-all placeholder:text-gray-400";

  return (
    // OVERLAY
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex justify-center items-end sm:items-center animate-in fade-in duration-300">
      
      {/* DRAWER CONTAINER */}
      <div className={cn(
        "bg-white w-full sm:max-w-xl flex flex-col shadow-2xl relative overflow-hidden",
        "h-[90vh] rounded-t-[2rem] animate-in slide-in-from-bottom-full duration-500", // Mobile
        "sm:h-auto sm:max-h-[85vh] sm:rounded-3xl sm:animate-in sm:zoom-in-95" // Desktop
      )}>

        {/* HANDLE & HEADER */}
        <div className="bg-white px-6 pt-6 pb-4 border-b border-gray-100 shrink-0 sticky top-0 z-10">
          {/* Mobile Handle */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-200 rounded-full sm:hidden" />
          
          <div className="flex justify-between items-start mt-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 bg-red-100 text-[#e30613] text-[10px] font-bold uppercase tracking-wider rounded-md">
                  Obrigatório
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight leading-none">{modalTitle}</h2>
              <p className="text-sm text-gray-500 mt-1 font-medium">Preencha {totalCampos} itens para continuar</p>
            </div>
            {isCancelable && (
              <button onClick={onClose} className="p-2 bg-gray-50 text-gray-400 rounded-full hover:bg-gray-100 transition-colors">
                <ChevronDown className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>

        {/* CONTENT SCROLL */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-white safe-area-bottom">
          <form id="dynamic-form" onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-8 pb-4">
            
            {formularios.map(form => {
              const camposVisiveis = form.campos.filter(c => (c.momento_preenchimento || []).includes(trigger! as MomentoEnum));
              if (camposVisiveis.length === 0) return null;

              return (
                <div key={form.id} className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                  
                  {/* Section Header */}
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-gray-100"></div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{form.tipo_evento?.nome || 'Perguntas'}</span>
                    <div className="h-px flex-1 bg-gray-100"></div>
                  </div>
                  
                  {camposVisiveis.map(campo => (
                    <Controller
                      key={campo.id}
                      name={`campo_${campo.id}`}
                      control={control}
                      rules={{ required: campo.obrigatorio }}
                      defaultValue={campo.tipo_campo === TipoCampoEnum.Booleano ? false : ""}
                      render={({ field, fieldState: { error } }) => (
                        <div className="group">
                          
                          {/* LABEL & ERROR */}
                          <div className="flex justify-between items-end mb-2">
                            <label htmlFor={field.name} className="block text-sm font-bold text-gray-700 ml-1">
                              {campo.label} {campo.obrigatorio && <span className="text-[#e30613]">*</span>}
                            </label>
                            {error && <span className="text-xs font-bold text-[#e30613] bg-red-50 px-2 py-0.5 rounded-md animate-pulse">Obrigatório</span>}
                          </div>

                          {/* INPUT TYPES */}
                          {(() => {
                            switch (campo.tipo_campo) {
                              case TipoCampoEnum.Texto:
                                return (
                                  <textarea 
                                    id={field.name} 
                                    {...field} 
                                    placeholder="Escreva sua resposta aqui..."
                                    className="w-full min-h-[120px] p-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-900 text-base focus:bg-white focus:border-[#e30613] outline-none resize-none transition-all placeholder:text-gray-400"
                                  />
                                );

                              case TipoCampoEnum.Numero:
                                return (
                                  <input 
                                    id={field.name}
                                    type="number"
                                    inputMode="decimal"
                                    {...field}
                                    className={inputStyle}
                                    placeholder="0"
                                  />
                                );

                              case TipoCampoEnum.Booleano:
                                return (
                                  <div 
                                    onClick={() => field.onChange(!field.value)}
                                    className={cn(
                                      "flex items-center justify-between p-4 rounded-2xl border-2 transition-all cursor-pointer active:scale-[0.99]",
                                      field.value 
                                        ? "bg-red-50 border-[#e30613]/30 shadow-sm" 
                                        : "bg-gray-50 border-transparent hover:bg-gray-100"
                                    )}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center transition-colors",
                                        field.value ? "bg-[#e30613] text-white" : "bg-gray-200 text-gray-400"
                                      )}>
                                        {field.value ? <Check className="w-6 h-6" /> : <X className="w-5 h-5" />}
                                      </div>
                                      <span className={cn("text-base font-bold", field.value ? "text-[#e30613]" : "text-gray-500")}>
                                        {field.value ? "Sim, confirmo" : "Não / Pendente"}
                                      </span>
                                    </div>
                                    {/* Fake Toggle Switch Visual */}
                                    <div className={cn("w-12 h-7 rounded-full relative transition-colors", field.value ? "bg-[#e30613]" : "bg-gray-300")}>
                                      <div className={cn("absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-all", field.value ? "left-6" : "left-1")} />
                                    </div>
                                  </div>
                                );

                              case TipoCampoEnum.Selecao:
                                return (
                                  <div className="relative">
                                    <select 
                                      id={field.name} 
                                      {...field} 
                                      className={cn(inputStyle, "appearance-none")}
                                    >
                                      <option value="">Toque para selecionar...</option>
                                      {campo.opcoes?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                                      <ChevronDown className="w-5 h-5" />
                                    </div>
                                  </div>
                                );

                              case TipoCampoEnum.Arquivo:
                                return (
                                  <div>
                                    {!field.value ? (
                                      <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all group">
                                        <div className="bg-white p-4 rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
                                          <Camera className="w-8 h-8 text-gray-400 group-hover:text-[#e30613]" />
                                        </div>
                                        <span className="text-sm font-bold text-gray-600">Adicionar Foto/Documento</span>
                                        <input
                                          id={field.name}
                                          type="file"
                                          accept="image/*,application/pdf"
                                          className="hidden"
                                          onChange={(e) => field.onChange(e.target.files?.[0] || null)}
                                        />
                                      </label>
                                    ) : (
                                      <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-2xl shadow-sm animate-in zoom-in-95">
                                        <div className="flex items-center gap-4 overflow-hidden">
                                          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-green-600 border border-green-100 shrink-0">
                                            <FileText className="w-6 h-6" />
                                          </div>
                                          <div className="flex flex-col min-w-0">
                                            <span className="text-xs font-bold text-green-700 uppercase tracking-wide">Arquivo Pronto</span>
                                            <span className="text-sm font-bold text-gray-900 truncate">
                                              {field.value instanceof File ? field.value.name : 'Selecionado'}
                                            </span>
                                          </div>
                                        </div>
                                        <button 
                                          type="button" 
                                          onClick={() => field.onChange(null)} 
                                          className="p-3 bg-white text-red-500 rounded-xl hover:bg-red-50 shadow-sm border border-transparent hover:border-red-100 transition-all"
                                        >
                                          <Trash2 className="w-5 h-5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );

                              default:
                                return <input id={field.name} {...field} className={inputStyle} />;
                            }
                          })()}
                        </div>
                      )}
                    />
                  ))}
                </div>
              );
            })}
          </form>
        </div>

        {/* FOOTER ACTION */}
        <div className="p-6 bg-white border-t border-gray-100 shrink-0 pb-safe">
          <div className="flex gap-3">
            {isCancelable && (
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 h-14 font-bold text-gray-600 bg-gray-100 rounded-2xl active:scale-[0.98] transition-transform"
              >
                Voltar
              </button>
            )}
            <button
              form="dynamic-form"
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "h-14 font-bold text-lg text-white bg-[#e30613] rounded-2xl shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2",
                !isCancelable ? "w-full" : "flex-[2]",
                isSubmitting && "opacity-70 cursor-not-allowed"
              )}
            >
              {isSubmitting ? <Loader2 className="animate-spin w-6 h-6"/> : "Confirmar e Enviar"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default FormularioObrigatorioModal;