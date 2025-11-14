import { Router } from 'express';
import LancamentoFinanceiroController from '../controller/Financeiro/LancamentoFinanceiroController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createLancamentoSchema, updateLancamentoSchema } from '../schemas/LancamentoFinanceiroSchema';

const lancamentoFinanceiroRoutes = Router();

lancamentoFinanceiroRoutes.post(
  '/lancamentos',
  authenticateToken,
  can('financeiro:criar'),
  validate(createLancamentoSchema),
  async (req, res) => {
    const resultado = await LancamentoFinanceiroController.createLancamento(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

lancamentoFinanceiroRoutes.get(
  '/lancamentos',
  authenticateToken,
  can('financeiro:listar'),
  async (req, res) => {
    // Passa os query params como filtros para o controller
    const resultado = await LancamentoFinanceiroController.findAllLancamentos(req.query);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

lancamentoFinanceiroRoutes.get(
  '/lancamentos/:id',
  authenticateToken,
  can('financeiro:visualizar'), // Suposição de permissão
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await LancamentoFinanceiroController.findLancamentoById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Lançamento não encontrado' });
    return res.status(200).json(resultado);
  }
);

lancamentoFinanceiroRoutes.put(
  '/lancamentos/:id',
  authenticateToken,
  can('financeiro:editar'),
  validate(updateLancamentoSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await LancamentoFinanceiroController.updateLancamento(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

lancamentoFinanceiroRoutes.delete(
  '/lancamentos/:id',
  authenticateToken,
  can('financeiro:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await LancamentoFinanceiroController.deleteLancamento(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default lancamentoFinanceiroRoutes;