import { Button } from "@/components/ui/Button";
import { MaskedInput } from "@/components/ui/MaskedInput";
import { cn } from "@/lib/utils";
import type { EventoFormData } from "@/schemas/EventoSchema";
import { 
  TrashIcon, 
  ArrowRightIcon, 
  PlusCircleIcon,
  Clock,
  Calendar,
  Timer
} from "lucide-react";
import { useFieldArray, type Control, type FieldErrors, type UseFormRegister, Controller, useWatch } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";

interface PromotoraDiariasFormProps {
  parentIndex: number;
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
}

const PromotoraDiariasForm = ({
  parentIndex,
  control,
  register,
  errors
}: PromotoraDiariasFormProps) => {

  const { fields, append, remove } = useFieldArray({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  // Observar valores para lógica condicional (ex: intervalo)
  const diariasValues = useWatch({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  return (
    <div className="space-y-3">
      {/* Header da Tabela (Apenas Desktop) */}
      {fields.length > 0 && (
        <div className="hidden md:grid grid-cols-12 gap-4 px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50/50 rounded-t-lg border-b border-gray-100">
          <div className="col-span-3">Data</div>
          <div className="col-span-3">Horário</div>
          <div className="col-span-3">Intervalo</div>
          <div className="col-span-2">Cachê</div>
          <div className="col-span-1 text-center">Ações</div>
        </div>
      )}

      <div className="space-y-3 md:space-y-1">
        <AnimatePresence initial={false}>
          {fields.map((field, index) => {
            const error = errors.promotoras?.[parentIndex]?.diarias?.[index];
            const permiteIntervalo = diariasValues?.[index]?.permite_intervalo;

            return (
              <motion.div
                key={field.id}
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "relative grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 p-4 md:p-2 items-end md:items-center bg-white md:bg-transparent rounded-xl md:rounded-lg border md:border-0 shadow-sm md:shadow-none border-gray-100 group hover:bg-gray-50/80 transition-colors",
                  (error) && "border-red-200 bg-red-50/30"
                )}
              >
                {/* 1. DATA */}
                <div className="col-span-1 md:col-span-3">
                  <label className="md:hidden text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3"/> Data
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      className={cn(
                        "w-full h-9 rounded-md border border-gray-200 bg-white px-3 text-sm outline-none transition-all focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613]",
                        error?.data_trabalho && "border-red-500"
                      )}
                      {...register(`promotoras.${parentIndex}.diarias.${index}.data_trabalho`)}
                    />
                  </div>
                  {error?.data_trabalho && <span className="text-[10px] text-red-500 ml-1">{error.data_trabalho.message}</span>}
                </div>

                {/* 2. HORÁRIO */}
                <div className="col-span-1 md:col-span-3">
                  <label className="md:hidden text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3"/> Horário
                  </label>
                  <div className={cn(
                    "flex items-center border rounded-md bg-white h-9 overflow-hidden transition-all focus-within:ring-1 focus-within:ring-[#e30613] focus-within:border-[#e30613]",
                    (error?.horario_inicio_previsto || error?.horario_fim_previsto) ? "border-red-500" : "border-gray-200"
                  )}>
                    <input
                      type="time"
                      className="flex-1 bg-transparent border-none text-center text-sm focus:ring-0 px-1"
                      {...register(`promotoras.${parentIndex}.diarias.${index}.horario_inicio_previsto`)}
                    />
                    <span className="text-gray-300 px-1"><ArrowRightIcon size={12}/></span>
                    <input
                      type="time"
                      className="flex-1 bg-transparent border-none text-center text-sm focus:ring-0 px-1"
                      {...register(`promotoras.${parentIndex}.diarias.${index}.horario_fim_previsto`)}
                    />
                  </div>
                </div>

                {/* 3. INTERVALO */}
                <div className="col-span-1 md:col-span-3">
                   <div className="flex items-center gap-2 h-9">
                      <label className="cursor-pointer flex items-center gap-2 select-none border border-gray-200 rounded-md px-2 h-full bg-white hover:border-gray-300 transition-colors">
                        <input 
                          type="checkbox"
                          className="rounded border-gray-300 text-[#e30613] focus:ring-[#e30613] w-4 h-4"
                          {...register(`promotoras.${parentIndex}.diarias.${index}.permite_intervalo`)}
                        />
                        <span className="text-xs text-gray-600 md:hidden xl:inline">Intervalo?</span>
                        <Timer className="w-3.5 h-3.5 text-gray-400 hidden md:block xl:hidden" />
                      </label>
                      
                      <div className={cn(
                        "flex-1 transition-all duration-200",
                        permiteIntervalo ? "opacity-100 pointer-events-auto" : "opacity-40 pointer-events-none grayscale"
                      )}>
                         <div className="relative">
                            <input
                              type="number"
                              placeholder="Min"
                              className="w-full h-9 rounded-md border border-gray-200 bg-white pl-2 pr-6 text-sm outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613]"
                              {...register(`promotoras.${parentIndex}.diarias.${index}.tempo_intervalo_minutos`, { valueAsNumber: true })}
                            />
                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">min</span>
                         </div>
                      </div>
                   </div>
                </div>

                {/* 4. CACHÊ */}
                <div className="col-span-1 md:col-span-2">
                  <label className="md:hidden text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                    Cachê (R$)
                  </label>
                  <Controller
                    name={`promotoras.${parentIndex}.diarias.${index}.cache_dia`}
                    control={control}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        mask={Number}
                        thousandsSeparator="."
                        radix=","
                        scale={2}
                        padFractionalZeros
                        prefix="R$ "
                        unmask
                        value={String(value ?? '')}
                        onAccept={onChange}
                        onBlur={onBlur}
                        ref={ref}
                        placeholder="R$ 0,00"
                        className={cn(
                          "h-9 w-full text-right font-medium",
                          error?.cache_dia && "border-red-500 focus:border-red-500 focus:ring-red-500"
                        )}
                      />
                    )}
                  />
                </div>

                {/* 5. REMOVER */}
                <div className="absolute top-2 right-2 md:relative md:top-auto md:right-auto col-span-1 text-right md:text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                    className="h-8 w-8 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </Button>
                </div>

              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* FOOTER / ADD BUTTON */}
      <div className="pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => append({ 
            data_trabalho: '', 
            cache_dia: null, 
            horario_inicio_previsto: '08:00', 
            horario_fim_previsto: '18:00',
            permite_intervalo: true,
            tempo_intervalo_minutos: 60
          })}
          className="w-full border-dashed border-gray-300 text-gray-500 hover:text-[#e30613] hover:border-[#e30613] hover:bg-red-50 h-10 gap-2 text-sm font-normal"
        >
          <PlusCircleIcon className="w-4 h-4" />
          Adicionar Diária
        </Button>
      </div>
    </div>
  );
};

export default PromotoraDiariasForm;