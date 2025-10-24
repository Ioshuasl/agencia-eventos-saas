// Arquivo: src/routes/RespostaFormularioRoutes.ts

import { Router } from 'express';
import RespostaFormularioController from '../controller/RespostaFormularioController';
import { authenticateToken } from '../middlewares/authMiddleware';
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
  authenticateToken, // Garante que o usuário está logado
  validate(createBulkRespostasSchema), // Valida o body da requisição
  async (req, res) => {
    const resultado = await RespostaFormularioController.createBulkRespostas(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Endpoint para LISTAR todas as respostas de uma diária de trabalho específica.
 * Esta rota é usada pelo Admin ou pela promotora para ver o que foi respondido.
 */
respostaFormularioRoutes.get(
  '/respostas-formulario/dia/:dia_trabalho_id',
  authenticateToken, // Garante que o usuário está logado
  can('formulario:visualizar_respostas'), // Garante permissão para ver
  validate(findRespostasSchema), // Valida o parâmetro :dia_trabalho_id
  async (req, res) => {
    // O schema 'findRespostasSchema' já validou e transformou o ID para número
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