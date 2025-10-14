import { Router } from 'express';
import RelatorioController from '../controller/RelatorioController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { getRelatorioSchema, getFluxoDeCaixaSchema } from '../schemas/RelatorioSchema';

const relatorioRoutes = Router();

relatorioRoutes.get(
  '/eventos/:id/relatorio-atividades',
  authenticateToken,
  can('relatorio:visualizar'),
  validate(getRelatorioSchema),
  async (req, res) => {
    const eventoId = parseInt(req.params.id, 10);
    const resultado = await RelatorioController.gerarRelatorioAtividadesPromotoras(eventoId);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

relatorioRoutes.get(
  '/eventos/:id/relatorio-financeiro',
  authenticateToken,
  can('relatorio:visualizar'),
  validate(getRelatorioSchema),
  async (req, res) => {
    const eventoId = parseInt(req.params.id, 10);
    const resultado = await RelatorioController.gerarRelatorioFinanceiroEvento(eventoId);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

relatorioRoutes.get(
  '/relatorios/analise-clientes',
  authenticateToken,
  can('relatorio:clientes'),
  async (req, res) => {
    const resultado = await RelatorioController.gerarRelatorioAnaliseClientes();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

relatorioRoutes.get(
  '/relatorios/rentabilidade-por-tipo',
  authenticateToken,
  can('relatorio:rentabilidade'),
  async (req, res) => {
    const resultado = await RelatorioController.gerarRelatorioRentabilidadePorTipo();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

relatorioRoutes.get(
  '/relatorios/fluxo-de-caixa',
  authenticateToken,
  can('relatorio:financeiro'),
  validate(getFluxoDeCaixaSchema),
  async (req, res) => {
    // O schema já validou e converteu os tipos
    const { dataInicio, dataFim } = req.query as any
    const resultado = await RelatorioController.gerarRelatorioFluxoDeCaixa(dataInicio, dataFim);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default relatorioRoutes;