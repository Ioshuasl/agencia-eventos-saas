import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { EventoFormData } from "@/schemas/EventoSchema";
import { PlusCircleIcon, TrashIcon } from "lucide-react";
import { useFieldArray, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";

interface PromotoraDiariasFormProps {
  parentIndex: number; // O 'index' da promotora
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
  
  // ✅ CORREÇÃO: Hook 'useFieldArray' chamado no nível superior do *novo* componente
  const { fields: diariaFields, append: appendDiaria, remove: removeDiaria } = useFieldArray({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  return (
    <div className="md:col-span-3 bg-slate-50 border-b border-[#2d2d2d]">
      <label className="block text-sm font-medium text-gray-700 mb-2">Diárias (Form)</label>
      <div className="space-y-3 pb-3">
        {diariaFields.map((diariaField, diariaIndex) => (
          <div key={diariaField.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-2 border border-gray-300 bg-white rounded shadow-sm">
            <Input
              id={`promotoras.${parentIndex}.diarias.${diariaIndex}.data_trabalho`}
              label="Data"
              type="date"
              {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.data_trabalho`)}
              error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.data_trabalho?.message}
              className={cn("flex-1", focusStyle)} 
            />
            <Input
              id={`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`}
              label="Cachê"
              type="number"
              step="0.01"
              {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
              error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.cache_dia?.message}
              className={cn("flex-1", focusStyle)} 
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("text-red-500 hover:text-red-700 hover:bg-red-50 self-end sm:self-center", focusStyle)} 
              onClick={() => removeDiaria(diariaIndex)}
              aria-label="Remover Diária"
            >
              <TrashIcon size={16} />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => appendDiaria({ data_trabalho: '', cache_dia: null })}
          className={cn("border-dashed border-gray-400 text-gray-600 hover:text-[#e30613] hover:border-[#e30613]", focusStyle)} 
        >
          <PlusCircleIcon className="w-4 h-4 mr-2" />
          Adicionar Diária
        </Button>
      </div>
      {/* Exibe erros do array de diárias */ }
      {errors.promotoras?.[parentIndex]?.diarias?.message && (
        <p className="mt-1 text-sm text-red-600">{errors.promotoras?.[parentIndex]?.diarias?.message}</p>
      )}
    </div>
  );
}

export default PromotoraDiariasForm