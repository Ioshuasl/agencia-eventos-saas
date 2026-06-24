import type { Request, Response, NextFunction } from 'express';
import type { MulterMemoryFile } from '../../../shared/integrations/storage/index.js';
import type { CadastroMembroFotoFiles } from '../../equipe/interfaces/membro_foto_interface.js';
import { cadastroMembroSchema } from '../schemas/cadastro_membro_schema.js';
import { conviteMembroSchema } from '../schemas/convite_membro_schema.js';
import { cadastroMembroService } from '../services/cadastro_membro_service.js';
import { conviteMembroService } from '../services/convite_membro_service.js';

function parseNestedField(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function parseCadastroMembroBody(req: Request) {
  const raw = { ...req.body } as Record<string, unknown>;

  if (raw.endereco !== undefined) {
    raw.endereco = parseNestedField(raw.endereco);
  }

  return cadastroMembroSchema.parse(raw);
}

function extractCadastroFotoFiles(req: Request): CadastroMembroFotoFiles | undefined {
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  if (!files) return undefined;

  const rosto = files.rosto as MulterMemoryFile[] | undefined;
  const corpo_inteiro = files.corpo_inteiro as MulterMemoryFile[] | undefined;

  if (!rosto?.length && !corpo_inteiro?.length) return undefined;
  return { rosto, corpo_inteiro };
}

export class CadastroMembroController {
  cadastrar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = parseCadastroMembroBody(req);
      const files = extractCadastroFotoFiles(req);
      const result = await cadastroMembroService.cadastrar(body, files);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  aceitarConvite = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = conviteMembroSchema.parse(req.body);
      const result = await conviteMembroService.aceitar(body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const cadastroMembroController = new CadastroMembroController();
