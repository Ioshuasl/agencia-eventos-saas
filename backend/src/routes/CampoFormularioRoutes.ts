import { Router } from 'express';
import CampoFormularioController from '../controller/CampoFormularioController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createCampoFormularioSchema, updateCampoFormularioSchema } from '../schemas/CampoFormularioSchema';

const campoFormularioRoutes = Router();

// As rotas de criação e listagem são aninhadas sob a rota de formulários
campoFormularioRoutes.post(
  '/formularios/:formularioId/campos',
  authenticateToken,
  can('formulario:editar'), // A mesma permissão de editar o formulário
  validate(createCampoFormularioSchema),
  async (req, res) => {
    const { formularioId } = req.params;
    const resultado = await CampoFormularioController.createCampo(Number(formularioId), req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

campoFormularioRoutes.get(
  '/formularios/:formularioId/campos',
  authenticateToken,
  can('formulario:visualizar'),
  async (req, res) => {
    const { formularioId } = req.params;
    const resultado = await CampoFormularioController.findCamposByFormulario(Number(formularioId));
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// As rotas de atualização e deleção podem operar diretamente no ID do campo
campoFormularioRoutes.put(
  '/campos/:id',
  authenticateToken,
  can('formulario:editar'),
  validate(updateCampoFormularioSchema),
  async (req, res) => {
    const { id } = req.params;
    const resultado = await CampoFormularioController.updateCampo(Number(id), req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

campoFormularioRoutes.delete(
  '/campos/:id',
  authenticateToken,
  can('formulario:editar'),
  async (req, res) => {
    const { id } = req.params;
    const resultado = await CampoFormularioController.deleteCampo(Number(id));
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default campoFormularioRoutes;