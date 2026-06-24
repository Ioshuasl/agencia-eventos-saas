import { z } from 'zod';

import { INTEGRACAO_PROVEDOR_VALUES } from '../enum/integracao_provedor_enum.js';
import { INTEGRACAO_VALOR_MASCARADO } from '../../../shared/utils/integracao_encryption.js';

const integracaoProvedorSchema = z.enum(INTEGRACAO_PROVEDOR_VALUES);

const integracaoChaveSchema = z
  .string()
  .trim()
  .min(1, 'Chave é obrigatória')
  .max(100, 'Chave deve ter no máximo 100 caracteres')
  .refine((chave) => !isStorageChaveProibida(chave), {
    message: 'Credenciais de armazenamento S3 não são configuráveis via API',
  });

const integracaoValorSchema = z
  .string()
  .trim()
  .min(1, 'Valor não pode ser vazio')
  .optional();

export const upsertIntegracaoConfigItemSchema = z.object({
  provedor: integracaoProvedorSchema,
  chave: integracaoChaveSchema,
  valor: integracaoValorSchema,
  ativo: z.boolean(),
});

export const upsertIntegracaoConfigSchema = z
  .object({
    integracoes: z
      .array(upsertIntegracaoConfigItemSchema)
      .min(1, 'Informe ao menos uma integração'),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();

    for (const [index, item] of data.integracoes.entries()) {
      const key = `${item.provedor}:${item.chave}`;
      if (seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicata de provedor/chave: ${item.provedor}/${item.chave}`,
          path: ['integracoes', index],
        });
      }
      seen.add(key);
    }
  });

export type UpsertIntegracaoConfigSchema = z.infer<typeof upsertIntegracaoConfigSchema>;

export function shouldPreserveIntegracaoValor(valor: string | undefined): boolean {
  if (valor === undefined) return true;
  return valor.trim() === '' || valor.trim() === INTEGRACAO_VALOR_MASCARADO;
}

function isStorageChaveProibida(chave: string): boolean {
  const normalized = chave.trim().toLowerCase();
  const blocked = [
    'aws_access_key_id',
    'aws_secret_access_key',
    'aws_region',
    'aws_bucket_name',
    'aws_s3_bucket',
    's3_bucket',
    's3_access_key',
    's3_secret_key',
  ];

  return blocked.includes(normalized) || normalized.startsWith('aws_') || normalized.startsWith('s3_');
}
