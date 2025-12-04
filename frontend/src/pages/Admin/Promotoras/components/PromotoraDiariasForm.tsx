import { Button } from "@/components/ui/Button";
import { MaskedInput } from "@/components/ui/MaskedInput";
import { cn } from "@/lib/utils";
import type { EventoFormData } from "@/schemas/EventoSchema";
import { 
  TrashIcon, 
  ClockIcon, 
  ArrowRightIcon, 
  CalendarIcon, // Novo ícone
  CalendarDaysIcon, 
  PlusCircleIcon
} from "lucide-react";
import { useFieldArray, type Control, type FieldErrors, type UseFormRegister, Controller, useWatch } from "react-hook-form";

interface PromotoraDiariasFormProps {
  parentIndex: number;
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  focusStyle: string;
}

const PromotoraDiariasForm = ({
  parentIndex,
  control,
  register,
  errors,
  focusStyle
}: PromotoraDiariasFormProps) => {

  const { fields: diariaFields, append: appendDiaria, remove: removeDiaria } = useFieldArray({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  const promotorasValues = useWatch({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  return (
    <div className="md:col-span-3 bg-slate-50 border-b border-[#2d2d2d] rounded-md mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
      
      {/* Header do Card */}
      <div className="flex justify-between items-center p-3 bg-gray-100 border-b rounded-t-md">
        <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <CalendarDaysIcon size={16} className="text-gray-500" /> 
          Agenda de Diárias
        </label>
        <span className="text-xs text-gray-500 hidden sm:inline-block">Defina os dias e horários de trabalho</span>
      </div>

      <div className="p-4 space-y-4">
        {diariaFields.map((diaria, diariaIndex) => {
          const permiteIntervalo = promotorasValues?.[diariaIndex]?.permite_intervalo ?? true;
          
          const hasTimeError = 
            errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.horario_inicio_previsto ||
            errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.horario_fim_previsto;

          const hasDateError = errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.data_trabalho;

          return (
            <div key={diaria.id} className="bg-white p-3 rounded border border-gray-200 shadow-sm relative group hover:border-gray-300 transition-colors">
              
              {/* Botão Remover (Absoluto no Mobile / Flex no Desktop) */}
              <div className="absolute top-2 right-2 md:relative md:top-auto md:right-auto md:flex md:justify-end md:mb-2">
                 <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn("text-gray-300 hover:text-red-600 hover:bg-red-50 h-6 w-6 transition-colors", focusStyle)}
                  onClick={() => removeDiaria(diariaIndex)}
                  title="Remover Diária"
                >
                  <TrashIcon size={14} />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                
                {/* 1. Data (Customizado com Ícone e Estilo Unificado) */}
                <div className="md:col-span-3">
                   <label className="block text-xs font-medium text-gray-700 mb-1">
                    Data do Trabalho *
                  </label>
                  <div className={cn(
                    "flex items-center border rounded-md bg-white px-2 h-9 transition-all",
                    "focus-within:ring-2 focus-within:ring-offset-1 focus-within:ring-[#e30613] focus-within:border-[#e30613]",
                    hasDateError ? "border-red-500" : "border-gray-300"
                  )}>
                    <CalendarIcon size={14} className="text-gray-400 mr-2 shrink-0" />
                    <input
                      type="date"
                      className={cn(
                        "flex-1 bg-transparent border-none text-sm text-gray-900 focus:ring-0 focus:outline-none p-0",
                        // Ajuste para deixar o date picker nativo ocupando toda a área clicável
                        "file:bg-transparent file:border-none" 
                      )}
                      {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.data_trabalho`)}
                    />
                  </div>
                  {hasDateError && (
                    <span className="text-[10px] text-red-500 mt-1 block">Data obrigatória</span>
                  )}
                </div>

                {/* 2. Horário Unificado (Início -> Fim) */}
                <div className="md:col-span-4">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Horário (Início <ArrowRightIcon size={10} className="inline mx-0.5"/> Fim) *
                  </label>
                  
                  <div className={cn(
                    "flex items-center border rounded-md bg-white h-9 transition-all overflow-hidden",
                    "focus-within:ring-2 focus-within:ring-offset-1 focus-within:ring-[#e30613] focus-within:border-[#e30613]",
                    hasTimeError ? "border-red-500" : "border-gray-300"
                  )}>
                    
                    <div className="pl-2 pr-1 text-gray-400">
                      <ClockIcon size={14} />
                    </div>

                    {/* Input Início */}
                    <input
                      type="time"
                      className="flex-1 bg-transparent border-none h-full text-sm text-center focus:ring-0 focus:outline-none"
                      {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.horario_inicio_previsto`)}
                    />

                    {/* Separador Visual */}
                    <div className="flex items-center justify-center px-2 text-gray-300 bg-gray-50 h-full border-l border-r border-gray-100">
                      <ArrowRightIcon size={12} />
                    </div>

                    {/* Input Fim */}
                    <input
                      type="time"
                      className="flex-1 bg-transparent border-none h-full text-sm text-center focus:ring-0 focus:outline-none"
                      {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.horario_fim_previsto`)}
                    />
                  </div>
                  {hasTimeError && (
                    <span className="text-[10px] text-red-500 mt-1 block">Horários obrigatórios</span>
                  )}
                </div>

                {/* 3. Cachê */}
                <div className="md:col-span-2">
                  <Controller
                    name={`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`}
                    control={control}
                    defaultValue={diaria.cache_dia ?? null}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        label="Cachê (R$) *"
                        mask={Number}
                        thousandsSeparator="."
                        radix=","    
                        scale={2}
                        padFractionalZeros={true}
                        prefix="R$ "
                        unmask={true}
                        value={String(value ?? '')}
                        onAccept={onChange}
                        onBlur={onBlur}
                        ref={ref}
                        error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.cache_dia?.message}
                        className={cn("h-9", focusStyle)}
                      />
                    )}
                  />
                </div>
                
                {/* 4. Intervalo (Checkbox + Input Compacto) */}
                <div className="md:col-span-3 flex flex-row items-end gap-0 bg-gray-50 rounded border border-gray-200 h-[58px] overflow-hidden">
                    <div className="flex flex-col justify-center items-center px-3 h-full border-r border-gray-200 bg-gray-100/50 hover:bg-gray-100 transition-colors">
                         <label className="text-[10px] font-bold text-gray-600 mb-1 cursor-pointer select-none" htmlFor={`intervalo-check-${diariaIndex}`}>
                            Intervalo
                         </label>
                         <input 
                            id={`intervalo-check-${diariaIndex}`}
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 text-[#e30613] focus:ring-[#e30613] cursor-pointer"
                            {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.permite_intervalo`)}
                         />
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-center px-2 py-1">
                         <label className="block text-[10px] font-medium text-gray-500 mb-0.5">Duração (min)</label>
                         <input
                            type="number"
                            placeholder="60"
                            disabled={!permiteIntervalo}
                            className={cn(
                                "w-full h-7 rounded border border-gray-300 bg-white px-2 text-xs text-center shadow-sm transition-colors",
                                "focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] focus:outline-none",
                                "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-100 disabled:border-gray-200",
                            )}
                            {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.tempo_intervalo_minutos`, {
                                valueAsNumber: true
                            })}
                         />
                    </div>
                </div>

              </div>
            </div>
          )
        })}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => appendDiaria({ 
              data_trabalho: '', 
              cache_dia: null,
              horario_inicio_previsto: '08:00',
              horario_fim_previsto: '18:00',
              permite_intervalo: false,
              tempo_intervalo_minutos: 60
          })}
          className={cn("w-full border-dashed border-gray-300 text-gray-500 hover:text-[#e30613] hover:border-[#e30613] hover:bg-red-50 transition-all", focusStyle)}
        >
          <PlusCircleIcon className="w-4 h-4 mr-2" />
          Adicionar Nova Diária
        </Button>
      </div>
    </div>
  );
};

export default PromotoraDiariasForm;