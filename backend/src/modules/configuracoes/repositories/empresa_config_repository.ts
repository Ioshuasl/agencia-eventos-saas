import type { Transaction } from 'sequelize';
import { Endereco } from '../../enderecos/models/endereco_model.js';
import type { EnderecoAttributes } from '../../enderecos/interfaces/endereco_interface.js';
import { EmpresaConfig } from '../models/empresa_config_model.js';
import type {
  EmpresaConfigAttributes,
  EmpresaConfigPublic,
  UpdateEmpresaDadosInput,
  UpdateEmpresaConfigFlagsInput,
} from '../interfaces/empresa_config_interface.js';

function toAttributes(row: InstanceType<typeof EmpresaConfig>): EmpresaConfigAttributes {
  return row.get({ plain: true }) as EmpresaConfigAttributes;
}

type EmpresaConfigRow = InstanceType<typeof EmpresaConfig> & {
  endereco?: InstanceType<typeof Endereco> | null;
};

function toPublic(row: EmpresaConfigRow): EmpresaConfigPublic {
  const base = toAttributes(row);
  const endereco = row.endereco
    ? (row.endereco.get({ plain: true }) as EnderecoAttributes)
    : null;

  return { ...base, endereco };
}

const includeEndereco = [{ model: Endereco, as: 'endereco', required: false }] as const;

const DEFAULT_CONFIG: Omit<EmpresaConfigAttributes, 'id' | 'updated_at'> = {
  razao_social: '',
  nome_fantasia: '',
  cnpj: '',
  telefone: '',
  email: '',
  endereco_id: null,
  logo_url: null,
  cor_primaria: null,
  cor_secundaria: null,
  autocadastro_cliente_ativo: false,
  autocadastro_fornecedor_ativo: false,
  autocadastro_membro_ativo: false,
  portal_cliente_habilitado: false,
  portal_fornecedor_habilitado: false,
};

export class EmpresaConfigRepository {
  async findFirst(): Promise<EmpresaConfigAttributes | null> {
    const row = await EmpresaConfig.findOne({ order: [['id', 'ASC']] });
    return row ? toAttributes(row) : null;
  }

  async findFirstPublic(transaction?: Transaction): Promise<EmpresaConfigPublic | null> {
    const row = (await EmpresaConfig.findOne({
      order: [['id', 'ASC']],
      include: [...includeEndereco],
      transaction,
    })) as EmpresaConfigRow | null;

    return row ? toPublic(row) : null;
  }

  async createDefault(transaction?: Transaction): Promise<EmpresaConfigAttributes> {
    const row = await EmpresaConfig.create(DEFAULT_CONFIG, { transaction });
    return toAttributes(row);
  }

  async updateDados(
    id: number,
    current: EmpresaConfigPublic,
    data: UpdateEmpresaDadosInput,
    transaction: Transaction,
  ): Promise<EmpresaConfigPublic | null> {
    let endereco_id = data.endereco_id !== undefined ? data.endereco_id : current.endereco_id;

    if (data.endereco) {
      const enderecoRow = await Endereco.create(data.endereco, { transaction });
      endereco_id = (enderecoRow.get({ plain: true }) as EnderecoAttributes).id;
    }

    const payload: Partial<EmpresaConfigAttributes> = {};
    if (data.razao_social !== undefined) payload.razao_social = data.razao_social.trim();
    if (data.nome_fantasia !== undefined) payload.nome_fantasia = data.nome_fantasia.trim();
    if (data.cnpj !== undefined) payload.cnpj = data.cnpj;
    if (data.telefone !== undefined) payload.telefone = data.telefone.trim();
    if (data.email !== undefined) payload.email = data.email.trim();
    if (data.cor_primaria !== undefined) payload.cor_primaria = data.cor_primaria;
    if (data.cor_secundaria !== undefined) payload.cor_secundaria = data.cor_secundaria;
    if (data.endereco_id !== undefined || data.endereco) {
      payload.endereco_id = endereco_id;
    }

    if (Object.keys(payload).length > 0) {
      await EmpresaConfig.update(payload, { where: { id }, transaction });
    }

    return this.findFirstPublic(transaction);
  }

  async updateLogoUrl(
    id: number,
    logoUrl: string | null,
    transaction?: Transaction,
  ): Promise<EmpresaConfigPublic | null> {
    await EmpresaConfig.update({ logo_url: logoUrl }, { where: { id }, transaction });
    return this.findFirstPublic(transaction);
  }

  async updateFlags(
    id: number,
    data: UpdateEmpresaConfigFlagsInput,
  ): Promise<EmpresaConfigAttributes | null> {
    const row = await EmpresaConfig.findByPk(id);
    if (!row) return null;
    await row.update(data);
    return toAttributes(row);
  }
}

export const empresaConfigRepository = new EmpresaConfigRepository();
