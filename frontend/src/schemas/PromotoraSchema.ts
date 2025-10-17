import z from "zod";
import { TipoChavePixEnum } from "@/enum/TipoChavePixEnum";

export const promotoraSchema = z.object({
  id: z.number().int().positive({ message: 'O ID deve ser um número positivo.' }),
  nome: z.string().min(1, { message: 'O nome da promotora é obrigatório.' }),
  cpf: z.string().length(11, { message: 'O CPF deve ter exatamente 11 dígitos.' }),
  instagram: z.string().optional(),
  telefone: z.string().min(10, { message: 'O telefone deve ter no mínimo 10 dígitos.' }),
  username: z.string().min(1, { message: 'O nome de usuário é obrigatório.' }),
  possui_carro: z.boolean(),
  possui_moto: z.boolean(),
  tipo_chave_pix: z.nativeEnum(TipoChavePixEnum, { message: 'Tipo de chave Pix inválido.' }),
  chave_pix: z.string().min(1, { message: 'A chave Pix é obrigatória.' }),
  endereco_id: z.number().int().positive({ message: 'O ID do endereço deve ser um número positivo.' }),
});

export type PromotoraFormData = z.infer<typeof promotoraSchema>;

