import { Router } from 'express';
import { upload } from '../config/s3'; // Importamos nossa configuração do Multer
import EventoFotoController from '../controller/EventoFotoController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { uploadFotoSchema } from '../schemas/EventoFotoSchema';

const eventoFotoRoutes = Router();

// Rota para fazer upload de uma ou mais fotos para um evento
eventoFotoRoutes.post(
    '/eventos/:eventoId/fotos',
    authenticateToken,
    can('evento:editar'),
    upload.array('fotos', 10), 
    validate(uploadFotoSchema),
    async (req: RequestWithUser, res) => {
        const eventoId = parseInt(req.params.eventoId, 10);
        const promotoraId = req.user!.id;
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            return res.status(400).json({ message: 'Nenhum arquivo enviado.' });
        }

        const resultado = await EventoFotoController.uploadFotos(eventoId, promotoraId, files);

        if (resultado && 'error' in resultado) {
            return res.status(400).json(resultado);
        }
        return res.status(201).json(resultado);
    }
);

export default eventoFotoRoutes;