import type { Request, Response, NextFunction } from 'express';

import { cadastroFornecedorSchema } from '../schemas/cadastro_fornecedor_schema.js';

import { conviteFornecedorSchema } from '../schemas/convite_fornecedor_schema.js';

import { cadastroFornecedorService } from '../services/cadastro_fornecedor_service.js';

import { conviteFornecedorService } from '../services/convite_fornecedor_service.js';

export class CadastroFornecedorController {
  cadastrar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = cadastroFornecedorSchema.parse(req.body);
      const result = await cadastroFornecedorService.cadastrar(body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  aceitarConvite = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = conviteFornecedorSchema.parse(req.body);
      const result = await conviteFornecedorService.aceitar(body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const cadastroFornecedorController = new CadastroFornecedorController();
