import { Router } from 'express';

// Importe todas as suas rotas
import avaliacaoRoutes from './AvaliacaoRoutes';
import clienteRoutes from './ClienteRoutes';
import eventoFotoRoutes from './EventoFotoRoutes';
import eventoRoutes from './EventoRoutes';
import experienciaRoutes from './ExperienciaRoutes';
import formularioRoutes from './FormularioRoutes';
import fornecedorRoutes from './FornecedorRoutes';
import lancamentoFinanceiroRoutes from './LancamentoFinanceiroRoutes';
import permissaoRoutes from './PermissaoRoutes';
import promotoraRoutes from './PromotoraRoutes';
import registroPontoRoutes from './RegistroPontoRoutes';
import usuarioRoutes from './UsuarioRoutes';
import cors from 'cors'
import respostaFormularioRoutes from './RespostaFormularioRoutes';
import ajusteDiariaRoutes from './AjusteDiariaRoutes';
import produtoFornecedorRoutes from './ProdutoFornecedorRoutes';
import categoriaFornecedorRoutes from './CategoriaFornecedorRoutes';
import tipoEventoRoutes from './TipoEventoRoutes';
import sequenciaRoutes from './SequenciaRoutes';
import dashboardRoutes from './DashboardRoutes';
import instanciaWhatsappRoutes from './instanciaWhatsappRoutes';
import categoriaFinanceiraRoutes from './CategoriaFinanceiraRoutes';
import perfilPromotoraRoutes from './PerfilPromotoraRoutes';
import uniformeRoutes from './UniformeRoutes';
import webhookRoutes from './WebhookRoutes';
import notaFiscalRoutes from './NotaFiscalRoutes';
import grupoWhatsappRoutes from './GrupoWhatsappRoutes';
import messagemTemplateRouter from './MensagemTemplateRoutes';

const router = Router();

router.use(cors())

// Use todas as rotas importadas
router.use(messagemTemplateRouter)
router.use(grupoWhatsappRoutes)
router.use(perfilPromotoraRoutes)
router.use(avaliacaoRoutes);
router.use(clienteRoutes);
router.use(eventoFotoRoutes);
router.use(eventoRoutes);
router.use(ajusteDiariaRoutes)
router.use(experienciaRoutes);
router.use(formularioRoutes);
router.use(fornecedorRoutes);
router.use(categoriaFornecedorRoutes)
router.use(produtoFornecedorRoutes)
router.use(lancamentoFinanceiroRoutes);
router.use(categoriaFinanceiraRoutes);
router.use(permissaoRoutes);
router.use(promotoraRoutes);
router.use(registroPontoRoutes);
router.use(usuarioRoutes);
router.use(respostaFormularioRoutes)
router.use(tipoEventoRoutes)
router.use(sequenciaRoutes)
router.use(dashboardRoutes)
router.use(instanciaWhatsappRoutes)
router.use(uniformeRoutes)
router.use('/webhooks', webhookRoutes);
router.use(notaFiscalRoutes)

export default router;