import z from "zod";

export const instanciaWhatsappSchema = z.object({
  nome_api: z.string()
    .min(3, { message: 'O nome da API deve ter no mínimo 3 caracteres.' }),

  numero_telefone: z.string()
    .min(10, { message: 'O telefone deve ter no mínimo 10 dígitos.' }) 
    .nullable() // Aceita null (vindo do banco)
    .optional() // Aceita undefined (campo não enviado)
    .or(z.literal('')), // Aceita string vazia (input limpo)

  // CORREÇÃO AQUI: Removemos .optional() antes do default.
  // Isso diz: "Se não vier nada, use []. O tipo final é string[]".
  funcoes_vinculadas: z.array(z.string()).default([]),

  ativa: z.boolean().default(true) // Removemos optional aqui também, pois default já resolve.
});

export type InstanciaWhatsappFormData = z.infer<typeof instanciaWhatsappSchema>;