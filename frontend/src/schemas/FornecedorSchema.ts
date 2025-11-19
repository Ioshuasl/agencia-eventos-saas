import { z } from 'zod';
import { enderecoSchema } from './EnderecoSchema'; // Schema original
import { validarCNPJ } from '@/functions/validarCNPJ'; // Importa a validação de CNPJ
import { siglasUFs } from '@/constants/ufsBrasil'; // Importa as UFs

// 1. Estende o schema de endereço para adicionar validações
const novoEnderecoSchema = enderecoSchema.extend({
  // Garante que o CEP tem 8 dígitos (já que o unmask=true remove o traço)
  cep: z.string().min(8, { message: "O CEP deve ter 8 dígitos." }),
  
  estado: z.enum(siglasUFs, {
    message: "O estado (UF) é obrigatório.",
  })
});

// 2. Schema principal do Fornecedor
export const fornecedorSchema = z.object({
  nome: z.string().min(1, { message: 'O nome do fornecedor é obrigatório.' }),
  
  // 3. Adiciona validação de CNPJ
  cnpj: z.string()
    .min(14, { message: 'O CNPJ deve ter 14 dígitos.' })
    .refine(validarCNPJ, {
      message: 'O CNPJ informado é inválido.'
    }),
  
  // 4. Garante que o telefone tem pelo menos 10 dígitos (unmask=true)
  telefone: z.string().min(10, { message: 'O telefone do fornecedor é obrigatório.' }),
  
  // 5. Usa o novo schema de endereço
  endereco: novoEnderecoSchema,
  //categoriaFornecedor_id: z.number({message: "A categoria do Fornecedor é obrigatório"}).positive()
});

// Este tipo será usado no formulário
export type FornecedorFormData = z.infer<typeof fornecedorSchema>;