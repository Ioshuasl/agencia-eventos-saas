// src/routes/RegistroPontoRoutes.ts

import { Router } from 'express';
import RegistroPontoController from '../controller/RegistroPontoController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { 
  registrarPontoSchema, 
  findRegistrosSchema 
} from '../schemas/RegistroPontoSchema'; // Este schema também será atualizado

const registroPontoRoutes = Router();

/**
 * Endpoint para a promotora BATER O PONTO (Entrada ou Saída) para uma diária.
 * [REFATORADO]
 */
registroPontoRoutes.post(
  '/registro-ponto/diaria/:dia_trabalho_id', // <-- Rota alterada
  authenticateToken,
  validate(registrarPontoSchema),
  async (req, res) => {
    // @ts-ignore
    const promotora_id_logada = req.user.id; 
    const { dia_trabalho_id } = req.params as any;
    const { tipo_registro, localizacao } = req.body; // <-- Payload do body

    const resultado = await RegistroPontoController.registrarPonto(
      dia_trabalho_id,
      tipo_registro,
      localizacao,
      promotora_id_logada
    );
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Endpoint para a promotora LISTAR seu histórico de pontos
 * (Rota mantida)
 */
registroPontoRoutes.get(
  '/registro-ponto/evento/:evento_id',
  // ... (rota inalterada)
  authenticateToken,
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