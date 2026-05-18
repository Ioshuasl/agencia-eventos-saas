/**
 * Composition root de models Sequelize.
 * Importar este módulo antes de `sequelize.sync()` garante registro e associações.
 */
import '../../modules/users/models/index.js';

export function registerAllModels(): void {
  // Side-effect imports acima registram models e associações por módulo.
}
