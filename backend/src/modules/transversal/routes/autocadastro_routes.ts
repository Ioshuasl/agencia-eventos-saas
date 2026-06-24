import { Router } from 'express';
import { autocadastroController } from '../controllers/autocadastro_controller.js';
import { cadastroClienteController } from '../controllers/cadastro_cliente_controller.js';
import { cadastroFornecedorController } from '../controllers/cadastro_fornecedor_controller.js';
import { cadastroMembroController } from '../controllers/cadastro_membro_controller.js';
import { optionalCadastroMembroUpload } from '../middlewares/cadastro_membro_upload_middleware.js';

/** Rotas públicas de auto-cadastro (sem JWT). */
const autocadastroRoutes = Router();

autocadastroRoutes.post('/cliente/convite', cadastroClienteController.aceitarConvite);
autocadastroRoutes.post('/cliente', cadastroClienteController.cadastrar);
autocadastroRoutes.post('/fornecedor/convite', cadastroFornecedorController.aceitarConvite);
autocadastroRoutes.post('/fornecedor', cadastroFornecedorController.cadastrar);
autocadastroRoutes.post('/membro/convite', cadastroMembroController.aceitarConvite);
autocadastroRoutes.post(
  '/membro',
  optionalCadastroMembroUpload,
  cadastroMembroController.cadastrar,
);
autocadastroRoutes.post('/convite', autocadastroController.aceitarConvite);

export { autocadastroRoutes };
