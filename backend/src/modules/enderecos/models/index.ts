import { Endereco } from './endereco_model.js';

export function associateEnderecosModels(): void {
  // Sem associações outbound; FKs apontam para `enderecos` a partir de outros módulos.
}

associateEnderecosModels();

export { Endereco };
export type { EnderecoCreationAttributes } from './endereco_model.js';
