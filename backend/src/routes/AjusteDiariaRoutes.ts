import { Router } from 'express';
import AjusteDiariaController from '../controller/Evento/AjusteDiariaController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { 
  createAjusteSchema, 
  findAjustesSchema, 
  deleteAjusteSchema 
} from '../schemas/AjusteDiariaSchema';
import { upload } from '../config/s3'; // Importar configuração do Multer/S3

const ajusteDiariaRoutes = Router();

ajusteDiariaRoutes.post(
  '/ajustes-diaria/dia/:dia_trabalho_id',
  authenticateToken,
  upload.single('comprovante'), // Middleware de Upload (campo 'comprovante')
  validate(createAjusteSchema),
  async (req: RequestWithUser, res) => {
    const promotora_id_logada = req.user!.id; 
    const { dia_trabalho_id } = req.params as any;

    // Passamos req.file para o controller
    const resultado = await AjusteDiariaController.createAjuste(
      req.body,
      dia_trabalho_id,
      promotora_id_logada,
      req.file // Arquivo opcional (validado no controller)
    );
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

ajusteDiariaRoutes.get(
  '/ajustes-diaria/dia/:dia_trabalho_id',
  authenticateToken,
  validate(findAjustesSchema),
  async (req: RequestWithUser, res) => {
    const promotora_id_logada = req.user!.id;
    const { dia_trabalho_id } = req.params as any;

    const resultado = await AjusteDiariaController.findAjustesByDiaTrabalho(
      dia_trabalho_id,
      promotora_id_logada
    );

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

ajusteDiariaRoutes.delete(
  '/ajustes-diaria/:ajuste_id',
  authenticateToken,
  validate(deleteAjusteSchema),
  async (req: RequestWithUser, res) => {
    const promotora_id_logada = req.user!.id;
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