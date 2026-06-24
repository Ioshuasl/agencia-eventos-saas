import { Endereco } from '../../enderecos/models/endereco_model.js';
import { EmpresaConfig } from './empresa_config_model.js';
import { IntegracaoConfig } from './integracao_config_model.js';

export function associateConfiguracoesModels(): void {
  EmpresaConfig.belongsTo(Endereco, {
    foreignKey: 'endereco_id',
    as: 'endereco',
  });
}

associateConfiguracoesModels();

export { EmpresaConfig, IntegracaoConfig };
export type { EmpresaConfigCreationAttributes } from './empresa_config_model.js';
export type { IntegracaoConfigCreationAttributes } from './integracao_config_model.js';
