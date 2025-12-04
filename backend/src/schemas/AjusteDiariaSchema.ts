import { z } from 'zod';
import { AjusteDiariaTipoEnum } from '../enum/AjusteDiariaTipoEnum';

const createAjusteBodySchema = z.object({
  tipo: z.nativeEnum(AjusteDiariaTipoEnum, {
    message: "O tipo deve ser 'gasto_extra' ou 'desconto'."
  }),
  descricao: z.string().min(1, { 
    message: 'A descrição é obrigatória.' 
  }).max(255, { message: 'Descrição muito longa.' }),
  
  // coerce é necessário para formulários com upload de arquivo
  valor: z.coerce.number().positive({ 
    message: 'O valor deve ser positivo.' 
  })
});

const diaTrabalhoParamsSchema = z.object({
  dia_trabalho_id: z.string().regex(/^\d+$/, { 
    message: "O ID da diária de trabalho deve ser um número." 
  }).transform(Number)
});

const ajusteParamsSchema = z.object({
  ajuste_id: z.string().regex(/^\d+$/, { 
    message: "O ID do ajuste deve ser um número." 
  }).transform(Number)
});

export const createAjusteSchema = z.object({
  body: createAjusteBodySchema,
  params: diaTrabalhoParamsSchema
});

export const findAjustesSchema = z.object({
  params: diaTrabalhoParamsSchema
});

export const deleteAjusteSchema = z.object({
  params: ajusteParamsSchema
});