// Arquivo: src/routes/AjusteDiariaRoutes.ts

import { Router } from 'express';
import AjusteDiariaController from '../controller/AjusteDiariaController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { 
  createAjusteSchema, 
  findAjustesSchema, 
  deleteAjusteSchema 
} from '../schemas/AjusteDiariaSchema';

const ajusteDiariaRoutes = Router();

/**
 * Endpoint para a promotora ADICIONAR um novo gasto ou desconto
 * à sua própria diária de trabalho.
 */
ajusteDiariaRoutes.post(
  '/ajustes-diaria/dia/:dia_trabalho_id',
  authenticateToken,
  can('promotora:gerenciar_diaria'), // Permissão para promotora logada
  validate(createAjusteSchema),
  async (req, res) => {
    // @ts-ignore (req.user é injetado pelo authenticateToken)
    const promotora_id_logada = req.user.id; 
    const { dia_trabalho_id } = req.params as any;

    const resultado = await AjusteDiariaController.createAjuste(
      req.body,
      dia_trabalho_id,
      promotora_id_logada
    );
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Endpoint para a promotora LISTAR todos os seus gastos/descontos
 * de uma diária específica.
 */
ajusteDiariaRoutes.get(
  '/ajustes-diaria/dia/:dia_trabalho_id',
  authenticateToken,
  can('promotora:visualizar_diaria'), // Permissão para promotora logada
  validate(findAjustesSchema),
  async (req, res) => {
    // @ts-ignore
    const promotora_id_logada = req.user.id;
    const { dia_trabalho_id } = req.params as any;

    const resultado = await AjusteDiariaController.findAjustesByDiaTrabalho(
      dia_trabalho_id,
      promotora_id_logada
    );

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

/**
 * Endpoint para a promotora DELETAR um gasto ou desconto
 * que ela lançou.
 */
ajusteDiariaRoutes.delete(
  '/ajustes-diaria/:ajuste_id',
  authenticateToken,
  can('promotora:gerenciar_diaria'), // Permissão para promotora logada
  validate(deleteAjusteSchema),
  async (req, res) => {
    // @ts-ignore
    const promotora_id_logada = req.user.id;
    const { ajuste_id } = req.params as any;

    const resultado = await AjusteDiariaController.deleteAjuste(
      ajuste_id,
      promotora_id_logada
    );

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default ajusteDiariaRoutes;