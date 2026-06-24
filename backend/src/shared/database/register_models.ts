/**
 * Composition root de models Sequelize.
 * Importar este módulo antes de `sequelize.sync()` garante registro e associações.
 * Ordem: enderecos → users → configuracoes (FKs).
 */
import '../../modules/enderecos/models/index.js';
import '../../modules/users/models/index.js';
import '../../modules/clientes/models/index.js';
import '../../modules/configuracoes/models/index.js';
import '../../modules/orcamentos/models/index.js';
import '../../modules/eventos/models/index.js';
import '../../modules/fornecedores/models/index.js';
import '../../modules/equipe/models/index.js';
import '../../modules/financeiro/models/index.js';
import '../../modules/formularios/models/index.js';
import '../../modules/checklist/models/index.js';
import '../../modules/dashboard/models/index.js';

export function registerAllModels(): void {
  // Side-effect imports acima registram models e associações por módulo.
}
