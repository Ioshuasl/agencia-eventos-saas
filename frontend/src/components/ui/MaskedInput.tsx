// src/components/ui/MaskedInput.tsx (Corrigido)

import * as React from 'react';
import { cn } from "@/lib/utils";
import { Label } from '@/components/ui/label'; // Importa o Label
import { IMaskInput, type IMaskInputProps } from 'react-imask'; // Importa o componente e o TIPO

// 1. Usa um 'type' alias em vez de 'interface extends'
//    Combina as props do IMask com as props do seu Input (label, error, etc.)
export type MaskedInputProps = IMaskInputProps<HTMLInputElement> & {
  label: string | null;
  error?: string;
  className?: string; // Adiciona className
  id?: string;        // Adiciona id
  name?: string;      // Adiciona name
};

/**
 * Componente de Input com Máscara (react-imask) que
 * replica a estrutura e estilos do seu Input.tsx.
 * Deve ser usado com o <Controller> do react-hook-form.
 */
export const MaskedInput = React.forwardRef<HTMLInputElement, MaskedInputProps>(
  ({ label, error, className, id, name, ...props }, ref) => {
    
    // 2. Recria a mesma estrutura de DOM do seu Input.tsx
    return (
      <div className="w-full">
        <Label 
          htmlFor={id || name} 
          className={cn("block text-sm font-medium text-gray-700", error && "text-red-600")}
        >
          {label}
        </Label>
        <div className="mt-1">
          <IMaskInput
            {...props} // Passa (mask, unmask, value, onAccept, onBlur, etc.)
            id={id}
            name={name}
            inputRef={ref} // Passa a ref para o input interno
            
            // 3. Aplica as mesmas classes de estilo do seu Input.tsx
            className={cn(
              "w-full px-3 py-2 border rounded-md shadow-sm transition-colors",
              error
                ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500',
              className // Permite adicionar classes extras
            )}
            aria-invalid={!!error}
          />
        </div>
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
    );
  }
);

MaskedInput.displayName = 'MaskedInput';