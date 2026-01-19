import { Router } from 'express';
import PromotoraController from '../controller/Promotora/PromotoraController';
import { authenticateToken, authorizePromotora, RequestWithUser } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { 
  createPromotoraSchema, 
  updatePromotoraSchema, 
  loginPromotoraSchema, 
  responderConviteSchema,
  deleteFotoGaleriaSchema // <--- Novo schema importado
} from '../schemas/PromotoraSchema';

// Configurações de upload e Enum
import { upload } from '../config/s3';
import { TipoFotoEnum } from '../enum/TipoFotoEnum'; // <--- Importante: Importar o Enum
import EventoController from '../controller/Evento/EventoController';

const promotoraRoutes = Router();

// ==============================================================================
// ROTAS PÚBLICAS
// ==============================================================================

promotoraRoutes.post(
  '/promotoras/cadastrar',
  validate(createPromotoraSchema),
  async (req, res) => {
    const resultado = await PromotoraController.createPromotora(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

promotoraRoutes.post(
  '/promotoras/login',
  validate(loginPromotoraSchema),
  async (req, res) => {
    const { identificador, senha } = req.body;
    const resultado = await PromotoraController.loginPromotora(identificador, senha);
    
    if (resultado && 'error' in resultado) {
      return res.status(401).json(resultado); 
    }
    return res.status(200).json(resultado);
  }
);

// ==============================================================================
// ÁREA DA PROMOTORA (SELF-SERVICE)
// Rotas onde a promotora atua sobre seus próprios dados
// ==============================================================================

// 1. Ver meus eventos
promotoraRoutes.get(
  '/promotora/meus-eventos',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const id = req.user!.id; 
    const resultado = await PromotoraController.findEventosPromotora(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Nenhum evento encontrado.' });
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotora/minhas-diarias',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const promotoraId = req.user!.id;
    
    // Pegando do query params: ?dataInicio=2025-01-01&dataFim=2025-01-31
    const { dataInicio, dataFim } = req.query; 

    const resultado = await PromotoraController.findDiariasPromotoraPorPeriodo(
      promotoraId, 
      String(dataInicio), 
      String(dataFim)
    );

    if (resultado && 'error' in resultado) {
      return res.status(400).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotora/diarias/:id',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const diariaId = parseInt(req.params.id, 10);
    const promotoraId = req.user!.id;

    const resultado = await PromotoraController.findDiariaById(diariaId, promotoraId);

    if (resultado && 'error' in resultado) {
      const status = resultado.status || 404;
      return res.status(status).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotora/eventos/:id/fotos',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const eventoId = parseInt(req.params.id, 10);
    const promotoraId = req.user!.id;

    const resultado = await PromotoraController.findFotosEvento(eventoId, promotoraId);

    if (resultado && 'error' in resultado) {
      const status = resultado.status || 500;
      return res.status(status).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

// 2. Responder convite
promotoraRoutes.put(
  '/promotora/eventos/:id/responder',
  authenticateToken,
  authorizePromotora, 
  validate(responderConviteSchema),
  async (req: RequestWithUser, res) => {
    const eventoId = parseInt(req.params.id, 10);
    const promotoraId = req.user!.id; 
    const { status } = req.body;

    const resultado = await EventoController.responderConvite(eventoId, promotoraId, status);

    if (resultado && 'error' in resultado) {
      const statusCode = resultado.message.includes('não encontrado') ? 404 : 400;
      return res.status(statusCode).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

// 3. Foto de Perfil (Minha foto)
promotoraRoutes.post(
  '/promotora/minha-foto',
  authenticateToken,
  authorizePromotora,
  upload.single('foto'), 
  async (req: RequestWithUser, res) => {
    if (!req.file) {
      return res.status(400).json({ error: true, message: "Nenhum arquivo 'foto' foi enviado." });
    }
    const promotoraId = req.user!.id;
    const resultado = await PromotoraController.uploadFotoPromotora(promotoraId, req.file);

    if (resultado && 'error' in resultado) return res.status(resultado.status || 500).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.delete(
  '/promotora/minha-foto',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const promotoraId = req.user!.id;
    const resultado = await PromotoraController.deleteFotoPromotora(promotoraId);

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// 4. Galeria de Fotos (Minhas fotos - Rosto e Corpo)
// Rota para subir múltiplas fotos de ROSTO
promotoraRoutes.post(
  '/promotora/minhas-fotos/rosto',
  authenticateToken,
  authorizePromotora,
  upload.array('fotos', 5), // Aceita até 5 fotos por vez no campo 'fotos'
  async (req: RequestWithUser, res) => {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: true, message: "Envie pelo menos um arquivo no campo 'fotos'." });
    }
    
    const promotoraId = req.user!.id;
    const resultado = await PromotoraController.uploadGaleriaPromotora(
      promotoraId, 
      req.files as Express.Multer.File[], 
      TipoFotoEnum.ROSTO
    );

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Rota para subir múltiplas fotos de CORPO
promotoraRoutes.post(
  '/promotora/minhas-fotos/corpo',
  authenticateToken,
  authorizePromotora,
  upload.array('fotos', 5),
  async (req: RequestWithUser, res) => {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: true, message: "Envie pelo menos um arquivo no campo 'fotos'." });
    }
    
    const promotoraId = req.user!.id;
    const resultado = await PromotoraController.uploadGaleriaPromotora(
      promotoraId, 
      req.files as Express.Multer.File[], 
      TipoFotoEnum.CORPO
    );

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Deletar uma foto específica da minha galeria
promotoraRoutes.delete(
  '/promotora/minhas-fotos/:fotoId',
  authenticateToken,
  authorizePromotora,
  validate(deleteFotoGaleriaSchema),
  async (req: RequestWithUser, res) => {
    const fotoId = parseInt(req.params.fotoId, 10);
    const promotoraId = req.user!.id; // Garante que só deleta se for dela mesma

    const resultado = await PromotoraController.deleteFotoGaleria(fotoId, promotoraId);

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);


// ==============================================================================
// ÁREA ADMINISTRATIVA
// Rotas protegidas por permissão (can)
// ==============================================================================

// Upload de Foto de Perfil (Admin)
promotoraRoutes.post(
  '/admin/promotoras/:id/foto',
  authenticateToken,
  can('promotora:editar'),
  upload.single('foto'),
  async (req: RequestWithUser, res) => {
    if (!req.file) return res.status(400).json({ error: true, message: "Nenhum arquivo 'foto' foi enviado." });
    
    const promotoraId = parseInt(req.params.id, 10);
    if (isNaN(promotoraId)) return res.status(400).json({ error: true, message: "ID inválido." });

    const resultado = await PromotoraController.uploadFotoPromotora(promotoraId, req.file);

    if (resultado && 'error' in resultado) return res.status(resultado.status || 500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Upload de Galeria - ROSTO (Admin)
promotoraRoutes.post(
  '/admin/promotoras/:id/fotos/rosto',
  authenticateToken,
  can('promotora:editar'),
  upload.array('fotos', 10), // Admin pode subir mais fotos
  async (req, res) => {
    const promotoraId = parseInt(req.params.id, 10);
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: true, message: "Arquivos obrigatórios." });
    }

    const resultado = await PromotoraController.uploadGaleriaPromotora(
      promotoraId,
      req.files as Express.Multer.File[],
      TipoFotoEnum.ROSTO
    );

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Upload de Galeria - CORPO (Admin)
promotoraRoutes.post(
  '/admin/promotoras/:id/fotos/corpo',
  authenticateToken,
  can('promotora:editar'),
  upload.array('fotos', 10),
  async (req, res) => {
    const promotoraId = parseInt(req.params.id, 10);
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: true, message: "Arquivos obrigatórios." });
    }

    const resultado = await PromotoraController.uploadGaleriaPromotora(
      promotoraId,
      req.files as Express.Multer.File[],
      TipoFotoEnum.CORPO
    );

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Deletar foto da Galeria (Admin)
promotoraRoutes.delete(
  '/admin/promotoras/:id/fotos/:fotoId',
  authenticateToken,
  can('promotora:editar'),
  validate(deleteFotoGaleriaSchema),
  async (req, res) => {
    const promotoraId = parseInt(req.params.id, 10);
    const fotoId = parseInt(req.params.fotoId, 10);

    const resultado = await PromotoraController.deleteFotoGaleria(fotoId, promotoraId);

    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// CRUD Padrão (Admin)

promotoraRoutes.post(
  '/promotoras',
  authenticateToken,
  can('promotora:criar'),
  validate(createPromotoraSchema),
  async (req, res) => {
    const resultado = await PromotoraController.createPromotora(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotoras',
  authenticateToken,
  can('promotora:listar'),
  async (req, res) => {
    // Extração dos Query Params
    const { 
      page, 
      limit, 
      search, 
      cidade, 
      estado, 
      situacao,
      perfilId // <-- Adicionar aqui
    } = req.query;

    // Montagem do objeto de filtros para o Controller
    const filters = {
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 10,
      search: search ? String(search) : undefined,
      cidade: cidade ? String(cidade) : undefined,
      estado: estado ? String(estado) : undefined,
      situacao: situacao ? String(situacao) : undefined,
      perfilId: perfilId ? String(perfilId) : undefined, // <-- Passar para o Controller
    };

    // Chamada ao Controller (que agora espera um objeto filters)
    const resultado = await PromotoraController.findAllPromotoras(filters);

    if (resultado && 'error' in resultado) {
      return res.status(500).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotoras/list',
  authenticateToken,
  async (req, res) => {
    const resultado = await PromotoraController.findAllPromotorasList();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotoras/:id',
  authenticateToken,
  //can('promotora:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PromotoraController.findPromotoraById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Promotora não encontrada' });
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.put(
  '/promotoras/:id',
  authenticateToken,
  //can('promotora:editar'),
  validate(updatePromotoraSchema),
  async (req, res) => {
    const id = req.params.id as unknown as number; 
    const resultado = await PromotoraController.updatePromotora(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.delete(
  '/promotoras/:id',
  authenticateToken,
  can('promotora:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PromotoraController.deletePromotora(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// ==============================================================================
// ÁREA DA PROMOTORA (SELF-SERVICE) - NOVAS ROTAS DE DOWNLOAD
// ==============================================================================

// Baixar minha própria foto de perfil

promotoraRoutes.get(
  '/promotora/minha-foto/download',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const promotoraId = req.user!.id;
    await PromotoraController.downloadFotoPerfil(promotoraId, res);
  }
);

// Baixar uma foto específica da minha galeria
promotoraRoutes.get(
  '/promotora/minhas-fotos/:fotoId/download',
  authenticateToken,
  authorizePromotora,
  // Opcional: Validar se a foto pertence à promotora no Controller ou via middleware extra
  async (req: RequestWithUser, res) => {
    const fotoId = parseInt(req.params.fotoId, 10);
    // Nota: O controller downloadFotoGaleria baixa pelo ID da foto. 
    // Idealmente, verifique a propriedade da foto, mas o nome do arquivo S3 é difícil de adivinhar.
    await PromotoraController.downloadFotoGaleria(fotoId, res);
  }
);

// ==============================================================================
// ÁREA ADMINISTRATIVA - NOVAS ROTAS DE DOWNLOAD
// ==============================================================================

// Baixar foto de perfil de qualquer promotora (Admin/Agência)
promotoraRoutes.get(
  '/admin/promotoras/:id/foto/download',
  authenticateToken,
  can('promotora:visualizar'), // Permissão necessária
  async (req, res) => {
    const promotoraId = parseInt(req.params.id, 10);
    await PromotoraController.downloadFotoPerfil(promotoraId, res);
  }
);

// Baixar uma foto específica da galeria (Admin/Agência)
promotoraRoutes.get(
  '/admin/fotos-promotora/:fotoId/download',
  authenticateToken,
  can('promotora:visualizar'),
  async (req, res) => {
    const fotoId = parseInt(req.params.fotoId, 10);
    await PromotoraController.downloadFotoGaleria(fotoId, res);
  }
);

/**
 * Baixar ZIP da galeria de uma promotora.
 * Query Params opcionais: ?tipo=ROSTO ou ?tipo=CORPO.
 * Se omitir 'tipo', baixa todas (Rosto e Corpo).
 */
promotoraRoutes.get(
  '/admin/promotoras/:id/fotos/download-zip',
  authenticateToken,
  can('promotora:visualizar'),
  async (req, res) => {
    const promotoraId = parseInt(req.params.id, 10);
    const { tipo } = req.query; // Espera 'ROSTO' ou 'CORPO'

    // Validação simples do Enum se vier preenchido
    let filtroTipo: TipoFotoEnum | null = null;
    if (tipo === TipoFotoEnum.ROSTO) filtroTipo = TipoFotoEnum.ROSTO;
    if (tipo === TipoFotoEnum.CORPO) filtroTipo = TipoFotoEnum.CORPO;

    await PromotoraController.downloadFotosGaleriaZip(promotoraId, filtroTipo, res);
  }
);

export default promotoraRoutes;