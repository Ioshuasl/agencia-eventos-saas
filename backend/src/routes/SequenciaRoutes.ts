import { Router } from 'express';
import SequenciaController from '../controller/Sequencia/SequenciaController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { 
  createSequenciaSchema, 
  updateSequenciaSchema, 
  paramSequenciaSchema 
} from '../schemas/SequenciaSchema';

const sequenciaRoutes = Router();

// Listar Todas
sequenciaRoutes.get(
  '/sequencias',
  authenticateToken,
  async (req, res) => {
    // Chama o novo nome do método
    const resultado = await SequenciaController.findAllSequencias();
    // Em caso de erro, retorna 500 (padrão EventoRoutes)
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Criar Nova
sequenciaRoutes.post(
  '/sequencias',
  authenticateToken,
  validate(createSequenciaSchema),
  async (req, res) => {
    // Chama o novo nome do método
    const resultado = await SequenciaController.createSequencia(req.body);
    // Em caso de erro (ex: conflito), retorna 400 (padrão EventoRoutes)
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// Buscar por Nome (PK)
sequenciaRoutes.get(
  '/sequencias/:nome',
  authenticateToken,
  validate(paramSequenciaSchema),
  async (req, res) => {
    const { nome } = req.params;
    // Chama o novo nome do método
    const resultado = await SequenciaController.findSequenciaByNome(nome); 

    // Tratamento de erro (padrão EventoRoutes)
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    // Tratamento de "não encontrado" (padrão EventoRoutes)
    if (!resultado) return res.status(404).json({ message: 'Sequência não encontrada' }); 
    
    return res.status(200).json(resultado);
  }
);

// Atualizar (Configurar)
// (Padrão: PUT /eventos/:id)
sequenciaRoutes.put(
  '/sequencias/:nome',
  authenticateToken,
  validate(updateSequenciaSchema),
  async (req, res) => {
    const { nome } = req.params;
    // Chama o novo nome do método
    const resultado = await SequenciaController.updateSequencia(nome, req.body); 

    // Em caso de erro (ex: não encontrado), retorna 404 (padrão EventoRoutes)
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Deletar
// (Padrão: DELETE /eventos/:id)
sequenciaRoutes.delete(
  '/sequencias/:nome',
  authenticateToken,
  validate(paramSequenciaSchema),
  async (req, res) => {
    const { nome } = req.params;
    // Chama o novo nome do método
    const resultado = await SequenciaController.deleteSequencia(nome);

    // Em caso de erro (ex: não encontrado, proibido), retorna 404 (padrão EventoRoutes)
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    
    // Retorna 200 com a mensagem (padrão EventoRoutes)
    return res.status(200).json(resultado); 
  }
);

export default sequenciaRoutes;