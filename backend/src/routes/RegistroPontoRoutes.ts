import { Router } from 'express';
import RegistroPontoController from '../controller/Evento/RegistroPontoController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { 
  registrarPontoSchema, 
  findRegistrosSchema 
} from '../schemas/RegistroPontoSchema';
import { upload } from '../config/s3'; // Importar configuração do Multer/S3

const registroPontoRoutes = Router();

registroPontoRoutes.post(
  '/registro-ponto/registrar',
  authenticateToken,
  upload.single('foto'), // Middleware de Upload (campo 'foto')
  validate(registrarPontoSchema),
  async (req: RequestWithUser, res) => {
    
    if (!req.user || req.user.tipo !== 'promotora') {
      return res.status(403).json({ message: 'Acesso negado. Exclusivo para promotoras.' });
    }

    const promotora_id_logada = req.user.id; 

    // Passamos req.file para o controller
    const resultado = await RegistroPontoController.registrarPonto(
      req.body,
      promotora_id_logada,
      req.file // Arquivo opcional (validado no controller)
    );
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

registroPontoRoutes.get(
  '/registro-ponto/evento/:evento_id',
  authenticateToken,
  validate(findRegistrosSchema),
  async (req: RequestWithUser, res) => {
    if (!req.user || req.user.tipo !== 'promotora') return res.status(403).json({ message: 'Acesso negado.' });
    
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