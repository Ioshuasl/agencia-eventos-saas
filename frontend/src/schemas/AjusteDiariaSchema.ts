import { z } from 'zod';
import { AjusteDiariaTipoEnum } from '../enum/AjusteDiariaTipoEnum';

export const ajusteDiariaSchema = z.object({
  tipo: z.nativeEnum(AjusteDiariaTipoEnum, {
    message: "Tipo inválido."
  }),
  
  descricao: z.string().min(1, { 
    message: 'Descrição obrigatória.' 
  }),
  
  // Garantimos que o valor numérico é tratado corretamente
  valor: z.coerce.number({
    message: "O valor deve ser um número"
  }).positive({ 
    message: 'O valor deve ser maior que zero.' 
  }),

  // CORREÇÃO: Usar z.any() ou z.custom para evitar erro de "File | undefined" vs "FileList"
  // A validação real de "obrigatório se gasto extra" está sendo feita no Componente
  comprovante: z.any().optional()
});

export type AjusteDiariaFormData = z.infer<typeof ajusteDiariaSchema>;