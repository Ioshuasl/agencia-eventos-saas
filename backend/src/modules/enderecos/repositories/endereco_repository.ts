import { Endereco } from '../models/endereco_model.js';
import type {
  CreateEnderecoInput,
  EnderecoAttributes,
  UpdateEnderecoInput,
} from '../interfaces/endereco_interface.js';

function toAttributes(row: InstanceType<typeof Endereco>): EnderecoAttributes {
  return row.get({ plain: true }) as EnderecoAttributes;
}

export class EnderecoRepository {
  async create(data: CreateEnderecoInput): Promise<EnderecoAttributes> {
    const row = await Endereco.create(data);
    return toAttributes(row);
  }

  async findById(id: number): Promise<EnderecoAttributes | null> {
    const row = await Endereco.findByPk(id);
    return row ? toAttributes(row) : null;
  }

  async update(id: number, data: UpdateEnderecoInput): Promise<EnderecoAttributes | null> {
    const row = await Endereco.findByPk(id);
    if (!row) return null;
    await row.update(data);
    return toAttributes(row);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await Endereco.destroy({ where: { id } });
    return deleted > 0;
  }
}

export const enderecoRepository = new EnderecoRepository();
