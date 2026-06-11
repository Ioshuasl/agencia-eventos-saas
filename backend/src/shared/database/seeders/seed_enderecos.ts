import { Endereco } from '../../../modules/enderecos/models/endereco_model.js';
import type { EnderecoAttributes } from '../../../modules/enderecos/interfaces/endereco_interface.js';
import { UsuarioAdmin } from '../../../modules/users/models/usuario_admin_model.js';

const SAMPLE_ENDERECOS: Omit<EnderecoAttributes, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    cep: '01310100',
    logradouro: 'Avenida Paulista',
    numero: '1000',
    complemento: 'Sala 101',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
  },
  {
    cep: '30130100',
    logradouro: 'Avenida Afonso Pena',
    numero: '1500',
    complemento: null,
    bairro: 'Centro',
    cidade: 'Belo Horizonte',
    uf: 'MG',
  },
];

export async function seedEnderecos(): Promise<void> {
  if (process.env.SEED_ENDERECOS === 'false') return;

  const createdIds: number[] = [];

  for (const data of SAMPLE_ENDERECOS) {
    const [row] = await Endereco.findOrCreate({
      where: { cep: data.cep, numero: data.numero },
      defaults: data,
    });
    createdIds.push((row.get({ plain: true }) as EnderecoAttributes).id);
  }

  const adminEnderecoId = createdIds[0];
  if (adminEnderecoId) {
    const adminProfile = await UsuarioAdmin.findOne({ order: [['id', 'ASC']] });
    if (adminProfile && !adminProfile.get('endereco_id')) {
      await adminProfile.update({ endereco_id: adminEnderecoId });
    }
  }
}
