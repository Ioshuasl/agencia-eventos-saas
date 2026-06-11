import { AppError } from '../../../shared/utils/app_error.js';
import type {
  CreateEnderecoInput,
  EnderecoAttributes,
  UpdateEnderecoInput,
} from '../interfaces/endereco_interface.js';
import { enderecoRepository } from '../repositories/endereco_repository.js';

export class EnderecoService {
  async create(data: CreateEnderecoInput): Promise<EnderecoAttributes> {
    return enderecoRepository.create(data);
  }

  async findById(id: number): Promise<EnderecoAttributes> {
    const endereco = await enderecoRepository.findById(id);
    if (!endereco) {
      throw new AppError(404, 'Endereço não encontrado');
    }
    return endereco;
  }

  async update(id: number, data: UpdateEnderecoInput): Promise<EnderecoAttributes> {
    const updated = await enderecoRepository.update(id, data);
    if (!updated) {
      throw new AppError(404, 'Endereço não encontrado');
    }
    return updated;
  }

  async delete(id: number): Promise<void> {
    const deleted = await enderecoRepository.delete(id);
    if (!deleted) {
      throw new AppError(404, 'Endereço não encontrado');
    }
  }
}

export const enderecoService = new EnderecoService();
