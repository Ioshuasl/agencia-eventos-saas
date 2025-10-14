import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodObject } from 'zod';

/**
 * Middleware factory que usa um schema Zod para validar a requisição (body, params, query).
 * @param schema O schema Zod a ser aplicado.
 * @returns Um middleware do Express.
 */
export const validate = (schema: ZodObject) => 
  (req: Request, res: Response, next: NextFunction) => {
    try {
      // O 'parse' do Zod valida a requisição. Se falhar, ele joga um erro.
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      // Se a validação passar, continua para o controller.
      next();
    } catch (error) {
      // Se a validação falhar, captura o erro do Zod.
      if (error instanceof ZodError) {
        // Formata os erros para uma resposta JSON clara.
        return res.status(400).json({
          message: 'Erro de validação',
          errors: error.flatten().fieldErrors,
        });
      }
      // Trata outros erros inesperados.
      return res.status(500).json({ message: 'Erro interno do servidor' });
    }
};