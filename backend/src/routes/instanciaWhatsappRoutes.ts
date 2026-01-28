import { Router } from 'express';
import InstanciaWhatsappController from '../controller/Whatsapp/InstanciaWhatsappController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { InstanciaSchema, UpdateInstanciaSchema } from '../schemas/InstanciaWhatsappSchema';

const instanciaWhatsappRoutes = Router();

// Rota para criar uma nova instância
instanciaWhatsappRoutes.post('/instancias',authenticateToken, validate(InstanciaSchema), async (req, res) => {
    const resultado = await InstanciaWhatsappController.createInstancia(req.body);

    if (resultado && 'error' in resultado) {
      // Retorna 400 se for erro de validação ou duplicidade
      return res.status(400).json(resultado);
    }
    return res.status(201).json(resultado);
  }
);

// Rota para listar todas as instâncias
instanciaWhatsappRoutes.get(
  '/instancias',
  authenticateToken,
  //can('instancia:listar'),
  async (req, res) => {
    const resultado = await InstanciaWhatsappController.findAllInstancias();

    if (resultado && 'error' in resultado) {
      return res.status(500).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

instanciaWhatsappRoutes.get('/status/:instanceName', InstanciaWhatsappController.getConnectionStatus.bind(InstanciaWhatsappController));

// Rota para buscar uma instância por ID
instanciaWhatsappRoutes.get(
  '/instancias/:id',
  authenticateToken,
  //can('instancia:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await InstanciaWhatsappController.findInstanciaById(id);

    if (resultado && 'error' in resultado) {
      return res.status(500).json(resultado);
    }
    if (!resultado) {
      return res.status(404).json({ message: 'Instância não encontrada' });
    }
    return res.status(200).json(resultado);
  }
);

// Rota para atualizar uma instância
instanciaWhatsappRoutes.put(
  '/instancias/:id',
  authenticateToken,
  //can('instancia:editar'),
  validate(UpdateInstanciaSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await InstanciaWhatsappController.updateInstancia(id, req.body);

    if (resultado && 'error' in resultado) {

      const status = resultado.message === 'Instância não encontrada.' ? 404 : 400;
      return res.status(status).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

// Rota para deletar uma instância
instanciaWhatsappRoutes.delete(
  '/instancias/:id',
  authenticateToken,
  //can('instancia:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await InstanciaWhatsappController.deleteInstancia(id);

    if (resultado && 'error' in resultado) {
      return res.status(404).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

export default instanciaWhatsappRoutes;