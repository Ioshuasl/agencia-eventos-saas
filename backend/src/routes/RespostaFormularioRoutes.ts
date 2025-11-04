// src/routes/RespostaFormularioRoutes.ts

import { Router } from 'express';
import RespostaFormularioController from '../controller/RespostaFormularioController';
// ================== ADICIONADO ==================
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
// ================================================
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createBulkRespostasSchema, findRespostasSchema } from '../schemas/RespostaFormularioSchema';

const respostaFormularioRoutes = Router();

/**
 * Endpoint para CRIAR um conjunto de respostas para uma diária específica.
 * Esta rota é usada pela promotora logada em seu app.
 */
respostaFormularioRoutes.post(
  '/respostas-formulario',
  authenticateToken,
  validate(createBulkRespostasSchema),
  // ================== ALTERAÇÃO AQUI ==================
  async (req: RequestWithUser, res) => {
    // @ts-ignore (Sabemos que o user existe após o authenticateToken)
    const promotora_id_logada = req.user!.id; 

    const resultado = await RespostaFormularioController.createBulkRespostas(
      req.body,
      promotora_id_logada // Passa o ID seguro para o controlador
    );
  // ====================================================
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Endpoint para LISTAR todas as respostas de uma diária de trabalho específica.
 */
respostaFormularioRoutes.get(
  '/respostas-formulario/dia/:dia_trabalho_id',
  authenticateToken,
  can('formulario:visualizar_respostas'),
  validate(findRespostasSchema),
  async (req, res) => {
    // ... (Esta rota permanece inalterada, é para o Admin)
    const id = (req.params as any).dia_trabalho_id as number;
    const resultado = await RespostaFormularioController.findRespostasByDiaTrabalho(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado || (Array.isArray(resultado) && resultado.length === 0)) {
      return res.status(404).json({ message: 'Nenhuma resposta encontrada para esta diária' });
    }
    return res.status(200).json(resultado);
  }
);

export default respostaFormularioRoutes;