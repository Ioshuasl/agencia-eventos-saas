import { Router } from 'express';
import { upload } from '../config/s3'; 
import EventoFotoController from '../controller/Evento/EventoFotoController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
// Importa todos os schemas necessários
import {
    uploadFotoSchema,
    deleteFotoParamsSchema,
    deleteFotosBodySchema,
    downloadFotoParamsSchema, // <-- Novo
    downloadZipFotosBodySchema, // <-- Novo
    downloadZipEventoParamsSchema // <-- Novo
} from '../schemas/EventoFotoSchema';
import { can } from '../middlewares/authorization';

const eventoFotoRoutes = Router();

// Rota POST para UPLOAD (sem alterações)
eventoFotoRoutes.post(
    '/eventos/:eventoId/fotos',
    authenticateToken, 
    upload.array('fotos', 10), 
    //validate(uploadFotoSchema), // Schema aqui valida params E body se necessário
    async (req: RequestWithUser, res) => {
        const eventoId = parseInt(req.params.eventoId, 10);
        const usuarioIdUpload = req.user!.id; 
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            return res.status(400).json({ message: 'Nenhum arquivo enviado.' });
        }
        const resultado = await EventoFotoController.uploadFotos(eventoId, usuarioIdUpload, files);

        if (resultado && 'error' in resultado) return res.status(400).json(resultado);
        return res.status(201).json(resultado);
    }
);

// Rota DELETE para UMA FOTO (sem alterações)
eventoFotoRoutes.delete(
    '/fotos/:fotoId',
    authenticateToken, 
    validate(deleteFotoParamsSchema), 
    async (req: RequestWithUser, res) => {
        const fotoId = parseInt(req.params.fotoId, 10);
        const usuarioId = req.user!.id; 
        const resultado = await EventoFotoController.deleteFoto(fotoId, usuarioId);

        if (resultado && 'error' in resultado) return res.status(resultado.status || 400).json(resultado);
        return res.status(200).json(resultado); 
    }
);

// --- NOVA ROTA DELETE EM MASSA ---
eventoFotoRoutes.delete(
    '/fotos', // Endpoint para a coleção
    authenticateToken, // Requer autenticação
    validate(deleteFotosBodySchema), // Valida o body com o array de IDs
    async (req: RequestWithUser, res) => {
        const { fotoIds } = req.body; // Pega o array de IDs do corpo da requisição
        const usuarioId = req.user!.id; // Pega o ID do usuário que está tentando deletar

        // Chama o novo método do controller para deletar em massa
        const resultado = await EventoFotoController.deleteFotos(fotoIds, usuarioId);

        if (resultado && 'error' in resultado) {
            // Retorna erro se houver (ex: alguma foto não encontrada, falha na transação)
            return res.status(resultado.status || 400).json(resultado);
        }
        // Se sucesso, retorna 200 OK com a mensagem
        return res.status(200).json(resultado); 
    }
);

// Baixar UMA foto
eventoFotoRoutes.get(
    '/fotos/:fotoId/download',
    authenticateToken,
    can('evento:visualizar'), // Permissão para visualizar/baixar
    validate(downloadFotoParamsSchema),
    async (req: RequestWithUser, res) => {
        const fotoId = parseInt(req.params.fotoId, 10);
        // Passa o objeto 'res' para o controller poder fazer o stream
        await EventoFotoController.downloadFoto(fotoId, res);
        // O controller cuidará de enviar a resposta ou um erro
    }
);

// Baixar fotos SELECIONADAS (ZIP)
eventoFotoRoutes.post(
    '/fotos/download-zip',
    authenticateToken,
    can('evento:visualizar'),
    validate(downloadZipFotosBodySchema),
    async (req: RequestWithUser, res) => {
        const { fotoIds } = req.body;
        // Passa 'res' e os IDs para o controller
        await EventoFotoController.downloadFotosSelecionadasZip(fotoIds, res);
    }
);

// Baixar TODAS as fotos de um evento (ZIP)
eventoFotoRoutes.post(
    '/eventos/:eventoId/fotos/download-zip',
    authenticateToken,
    can('evento:visualizar'),
    validate(downloadZipEventoParamsSchema),
    async (req: RequestWithUser, res) => {
        const eventoId = parseInt(req.params.eventoId, 10);
        // Passa 'res' e o eventoId para o controller
        await EventoFotoController.downloadTodasFotosEventoZip(eventoId, res);
    }
);

export default eventoFotoRoutes;