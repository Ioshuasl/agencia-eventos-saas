import type { Request, Response, NextFunction } from 'express';

import { cadastroClienteSchema } from '../schemas/cadastro_cliente_schema.js';

import { conviteClienteSchema } from '../schemas/convite_cliente_schema.js';

import { cadastroClienteService } from '../services/cadastro_cliente_service.js';

import { conviteClienteService } from '../services/convite_cliente_service.js';



export class CadastroClienteController {

  cadastrar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const body = cadastroClienteSchema.parse(req.body);

      const result = await cadastroClienteService.cadastrar(body);

      res.status(201).json(result);

    } catch (error) {

      next(error);

    }

  };



  aceitarConvite = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {

      const body = conviteClienteSchema.parse(req.body);

      const result = await conviteClienteService.aceitar(body);

      res.status(201).json(result);

    } catch (error) {

      next(error);

    }

  };

}



export const cadastroClienteController = new CadastroClienteController();


