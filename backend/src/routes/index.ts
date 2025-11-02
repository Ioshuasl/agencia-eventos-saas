import { Router } from 'express';

// Importe todas as suas rotas
import avaliacaoRoutes from './AvaliacaoRoutes';
import campoFormularioRoutes from './CampoFormularioRoutes';
import clienteRoutes from './ClienteRoutes';
import eventoFotoRoutes from './EventoFotoRoutes';
import eventoRoutes from './EventoRoutes';
import experienciaRoutes from './ExperienciaRoutes';
import fechamentoRoutes from './FechamentoRoutes';
import formularioRoutes from './FormularioRoutes';
import fornecedorRoutes from './FornecedorRoutes';
import lancamentoFinanceiroRoutes from './LancamentoFinanceiroRoutes';
import permissaoRoutes from './PermissaoRoutes';
import promotoraRoutes from './PromotoraRoutes';
import registroPontoRoutes from './RegistroPontoRoutes';
import relatorioRoutes from './RelatorioRoutes';
import usuarioRoutes from './UsuarioRoutes';
import cors from 'cors'
import respostaFormularioRoutes from './RespostaFormularioRoutes';
import ajusteDiariaRoutes from './AjusteDiariaRoutes';
import produtoFornecedorRoutes from './ProdutoFornecedorRoutes';
import categoriaFornecedorRoutes from './CategoriaFornecedorRoutes';
import tipoEventoRoutes from './TipoEventoRoutes';

const router = Router();

router.use(cors())

// Use todas as rotas importadas
router.use(avaliacaoRoutes);
router.use(campoFormularioRoutes);
router.use(clienteRoutes);
router.use(eventoFotoRoutes);
router.use(eventoRoutes);
router.use(ajusteDiariaRoutes)
router.use(experienciaRoutes);
router.use(fechamentoRoutes);
router.use(formularioRoutes);
router.use(fornecedorRoutes);
router.use(categoriaFornecedorRoutes)
router.use(produtoFornecedorRoutes)
router.use(lancamentoFinanceiroRoutes);
router.use(permissaoRoutes);
router.use(promotoraRoutes);
router.use(registroPontoRoutes);
router.use(relatorioRoutes);
router.use(usuarioRoutes);
router.use(respostaFormularioRoutes)
router.use(tipoEventoRoutes)

export default router;