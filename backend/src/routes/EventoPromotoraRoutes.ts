import { Router } from 'express';
import EventoPromotoraController from '../controller/EventoPromotoraController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { updateDetalhesSchema } from '../schemas/EventoPromotoraSchema';

const eventoPromotoraRoutes = Router();

// Rota para a promotora atualizar seus gastos/descontos/relatório em uma participação de evento
eventoPromotoraRoutes.put(
  // O ID aqui é o da tabela 'evento_promotora', não do evento ou da promotora.
  '/participacoes-evento/:id', 
  authenticateToken,
  // Aqui não usamos `can`, pois a lógica de permissão está no controller
  // (só a própria promotora pode editar sua participação).
  validate(updateDetalhesSchema),
  async (req: RequestWithUser, res) => {
    const participacaoId = parseInt(req.params.id, 10);
    
    // O ID da promotora logada vem do token de autenticação
    const promotoraId = req.user!.id; // Assumindo que o ID no token é o ID da promotora

    const resultado = await EventoPromotoraController.updateDetalhes(participacaoId, promotoraId, req.body);
    
    if (resultado && 'error' in resultado) {
      return res.status(404).json(resultado); // 404 se a participação não for encontrada
    }
    return res.status(200).json(resultado);
  }
);

export default eventoPromotoraRoutes;