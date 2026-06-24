import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import type {
  CreateFornecedorContatoInput,
  FornecedorContatoAttributes,
  UpdateFornecedorContatoInput,
} from '../interfaces/fornecedor_contato_interface.js';
import { fornecedorContatoRepository } from '../repositories/fornecedor_contato_repository.js';
import { fornecedorRepository } from '../repositories/fornecedor_repository.js';

export class FornecedorContatoService {
  async list(fornecedorId: number): Promise<FornecedorContatoAttributes[]> {
    await this.assertFornecedorExists(fornecedorId);
    return fornecedorContatoRepository.findByFornecedorId(fornecedorId);
  }

  async findById(fornecedorId: number, contatoId: number): Promise<FornecedorContatoAttributes> {
    await this.assertFornecedorExists(fornecedorId);
    const contato = await fornecedorContatoRepository.findById(contatoId, fornecedorId);
    if (!contato) {
      throw new AppError(404, 'Contato não encontrado');
    }
    return contato;
  }

  async create(
    fornecedorId: number,
    data: CreateFornecedorContatoInput,
  ): Promise<FornecedorContatoAttributes> {
    await this.assertFornecedorExists(fornecedorId);

    return sequelize.transaction(async (transaction) => {
      const created = await fornecedorContatoRepository.create(fornecedorId, data, transaction);

      const total = await fornecedorContatoRepository.countByFornecedorId(fornecedorId, transaction);
      const shouldBePrincipal = data.principal === true || total === 1;

      if (shouldBePrincipal) {
        await fornecedorContatoRepository.setPrincipal(fornecedorId, created.id, transaction);
      }

      return created.id;
    }).then((id) => this.findById(fornecedorId, id));
  }

  async update(
    fornecedorId: number,
    contatoId: number,
    data: UpdateFornecedorContatoInput,
  ): Promise<FornecedorContatoAttributes> {
    await this.findById(fornecedorId, contatoId);

    return sequelize.transaction(async (transaction) => {
      const updated = await fornecedorContatoRepository.update(contatoId, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Contato não encontrado');
      }

      if (data.principal === true) {
        await fornecedorContatoRepository.setPrincipal(fornecedorId, contatoId, transaction);
      }

      return contatoId;
    }).then((id) => this.findById(fornecedorId, id));
  }

  async delete(fornecedorId: number, contatoId: number): Promise<void> {
    await this.findById(fornecedorId, contatoId);

    const deleted = await fornecedorContatoRepository.delete(contatoId);
    if (!deleted) {
      throw new AppError(404, 'Contato não encontrado');
    }
  }

  private async assertFornecedorExists(fornecedorId: number): Promise<void> {
    const fornecedor = await fornecedorRepository.findById(fornecedorId);
    if (!fornecedor) {
      throw new AppError(404, 'Fornecedor não encontrado');
    }
  }
}

export const fornecedorContatoService = new FornecedorContatoService();
