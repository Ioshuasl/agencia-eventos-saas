import { z } from 'zod';

// Schema para uma resposta individual dentro do array
const respostaIndividualSchema = z.object({
  campo_id: z.number().positive({ message: 'O ID do campo é obrigatório.' }),
  resposta: z.string().min(1, { message: 'A resposta não pode estar vazia.' }),
});

// Schema para o corpo da requisição, que contém um array de respostas
export const createRespostasSchema = z.object({
  body: z.object({
    evento_id: z.number().positive({ message: 'O ID do evento é obrigatório.' }),
    promotora_id: z.number().positive({ message: 'O ID da promotora é obrigatório.' }),
    respostas: z.array(respostaIndividualSchema).min(1, { message: 'É necessário enviar pelo menos uma resposta.' }),
  }),
});