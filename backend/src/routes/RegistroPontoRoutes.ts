// Arquivo: src/routes/RegistroPontoRoutes.ts

import { Router } from 'express';
import RegistroPontoController from '../controller/RegistroPontoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { 
  registrarPontoSchema, 
  findRegistrosSchema 
} from '../schemas/RegistroPontoSchema';

const registroPontoRoutes = Router();

/**
 * Endpoint para a promotora BATER O PONTO (Entrada ou Saída).
 * Esta é a rota principal do workflow diário.
 */
registroPontoRoutes.post(
  '/registro-ponto/registrar',
  authenticateToken,
  can('promotora:bater_ponto'), // Permissão específica para bater ponto
  validate(registrarPontoSchema),
  async (req, res) => {
    // @ts-ignore (req.user é injetado pelo authenticateToken)
    const promotora_id_logada = req.user.id; 

    const resultado = await RegistroPontoController.registrarPonto(
      req.body,
      promotora_id_logada
    );
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Endpoint para a promotora LISTAR seu histórico de pontos
 * em um evento específico.
 */
registroPontoRoutes.get(
  '/registro-ponto/evento/:evento_id',
  authenticateToken,
  can('promotora:visualizar_ponto'), // Permissão para ver seu histórico
  validate(findRegistrosSchema),
  async (req, res) => {
    // @ts-ignore
    const promotora_id_logada = req.user.id;
    const { evento_id } = req.params as any;

    const resultado = await RegistroPontoController.findMeusRegistrosNoEvento(
      promotora_id_logada,
      evento_id
    );

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default registroPontoRoutes;