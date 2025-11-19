import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MaskedInput } from "@/components/ui/MaskedInput";
import { cn } from "@/lib/utils";
import type { EventoFormData } from "@/schemas/EventoSchema";
import { PlusCircleIcon, TrashIcon } from "lucide-react";
import { useFieldArray, type Control, type FieldErrors, type UseFormRegister, Controller } from "react-hook-form";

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

  const { fields: diariaFields, append: appendDiaria, remove: removeDiaria } = useFieldArray({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  return (
    <div className="md:col-span-3 bg-slate-50 border-b border-[#2d2d2d]">
      <label className="block text-sm font-medium text-gray-700 mb-2">Diárias</label>

      <div className="p-4 space-y-3">
        {diariaFields.map((diaria, diariaIndex) => (
          <div key={diaria.id} className="flex items-start space-x-2">

            <Input
              id={`data_trabalho-${diaria.id}`}
              label="Data de Trabalho *"
              type="date"
              {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.data_trabalho`)}
              error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.data_trabalho?.message}
              className={cn("flex-1", focusStyle)}
            />

            <Controller
              name={`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`}
              control={control}
              defaultValue={diaria.cache_dia ?? null}
              render={({ field: { onChange, onBlur, value, ref } }) => (
                <MaskedInput
                  id={`cache_dia-${diaria.id}`}
                  label="Cachê Base (R$) *"

                  mask={Number}
                  thousandsSeparator="."
                  radix=","    

                  scale={2}
                  padFractionalZeros={true}
                  prefix="R$ "

                  unmask={true}
                  value={String(value ?? '')}

                  onAccept={(val) => {
                    onChange(val);
                  }}
                  onBlur={onBlur}
                  ref={ref}

                  error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.cache_dia?.message}
                  className={cn("flex-1", focusStyle)}
                  name={`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`}
                />
              )}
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
      {/* Exibe erros do array... */}
    </div>
  );
};

export default PromotoraDiariasForm;