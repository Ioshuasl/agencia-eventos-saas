// Arquivo: src/routes/RegistroPontoRoutes.ts (CORRIGIDO)

import { Router } from 'express';
import RegistroPontoController from '../controller/Evento/RegistroPontoController';
// Importamos a interface de request com o usuário
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { 
  registrarPontoSchema, 
  findRegistrosSchema 
} from '../schemas/RegistroPontoSchema';

const registroPontoRoutes = Router();

/**
 * Endpoint para a promotora BATER O PONTO (Entrada, Saída, Intervalos).
 * Esta é a rota principal do workflow diário.
 */
registroPontoRoutes.post(
  // 1. A rota correta não tem o ':dia_trabalho_id'
  '/registro-ponto/registrar',
  authenticateToken,
  validate(registrarPontoSchema),
  // 2. Usamos 'RequestWithUser' para ter a tipagem correta
  async (req: RequestWithUser, res) => {
    
    // 3. Adicionamos a verificação de segurança de tipo
    if (!req.user || req.user.tipo !== 'promotora') {
      return res.status(403).json({ message: 'Acesso negado. Esta rota é exclusiva para promotoras.' });
    }

    // 4. Pegamos o ID do usuário logado (promotora)
    const promotora_id_logada = req.user.id; 

    // 5. Chamamos o controller com os DOIS argumentos corretos:
    //    - req.body (que é o objeto 'data' contendo { evento_id, tipo_registro, localizacao })
    //    - promotora_id_logada
    const resultado = await RegistroPontoController.registrarPonto(
      req.body,
      promotora_id_logada
    );
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Endpoint para a promotora LISTAR seu histórico de pontos
 * em um evento específico.
 */
registroPontoRoutes.get(
  '/registro-ponto/evento/:evento_id',
  authenticateToken,
  validate(findRegistrosSchema),
  async (req: RequestWithUser, res) => {
    
    if (!req.user || req.user.tipo !== 'promotora') {
      return res.status(403).json({ message: 'Acesso negado.' });
    }
    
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