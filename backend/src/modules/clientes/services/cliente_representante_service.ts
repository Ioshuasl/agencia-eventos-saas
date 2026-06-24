import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { USER_TIPO, userService } from '../../users/users_public.js';
import { CLIENTE_TIPO } from '../enum/index.js';
import type {
  ClienteRepresentanteAttributes,
  CreateClienteRepresentanteInput,
  UpdateClienteRepresentanteInput,
} from '../interfaces/cliente_representante_interface.js';
import { ClientePjRepresentante } from '../models/cliente_representante_model.js';
import { clienteRepresentanteRepository } from '../repositories/cliente_representante_repository.js';
import { clienteRepository } from '../repositories/cliente_repository.js';

export class ClienteRepresentanteService {
  async list(clienteId: number): Promise<ClienteRepresentanteAttributes[]> {
    await this.assertClientePj(clienteId);
    return clienteRepresentanteRepository.findByClienteId(clienteId);
  }

  async findById(clienteId: number, id: number): Promise<ClienteRepresentanteAttributes> {
    await this.assertClientePj(clienteId);
    const representante = await clienteRepresentanteRepository.findById(id, clienteId);
    if (!representante) {
      throw new AppError(404, 'Representante não encontrado');
    }
    return representante;
  }

  async findByUserId(userId: number): Promise<ClienteRepresentanteAttributes | null> {
    return clienteRepresentanteRepository.findByUserId(userId);
  }

  async create(
    clienteId: number,
    data: CreateClienteRepresentanteInput,
  ): Promise<ClienteRepresentanteAttributes> {
    await this.assertClientePj(clienteId);
    await this.assertCpfAvailable(data.cpf);

    if (data.user_id != null) {
      await this.assertUserAvailableForRepresentante(data.user_id);
    }

    return sequelize.transaction(async (transaction) => {
      const created = await clienteRepresentanteRepository.create(clienteId, data, transaction);

      const all = await ClientePjRepresentante.findAll({
        where: { cliente_id: clienteId },
        transaction,
      });

      const shouldBePrincipal = data.principal === true || all.length === 1;

      if (shouldBePrincipal) {
        await clienteRepresentanteRepository.setPrincipal(clienteId, created.id, transaction);
      }

      return created.id;
    }).then((id) => this.findById(clienteId, id));
  }

  async update(
    clienteId: number,
    id: number,
    data: UpdateClienteRepresentanteInput,
  ): Promise<ClienteRepresentanteAttributes> {
    await this.findById(clienteId, id);

    if (data.cpf !== undefined) {
      await this.assertCpfAvailable(data.cpf, id);
    }

    if (data.user_id !== undefined && data.user_id !== null) {
      await this.assertUserAvailableForRepresentante(data.user_id, id);
    }

    return sequelize.transaction(async (transaction) => {
      const updated = await clienteRepresentanteRepository.update(id, data, transaction);
      if (!updated) {
        throw new AppError(404, 'Representante não encontrado');
      }

      if (data.principal === true) {
        await clienteRepresentanteRepository.setPrincipal(clienteId, id, transaction);
      }

      return id;
    }).then((representanteId) => this.findById(clienteId, representanteId));
  }

  async delete(clienteId: number, id: number): Promise<void> {
    const representante = await this.findById(clienteId, id);

    if (representante.user_id != null) {
      throw new AppError(
        409,
        'Representante possui conta de usuário vinculada — remova o vínculo antes de excluir',
      );
    }

    const deleted = await clienteRepresentanteRepository.delete(id);
    if (!deleted) {
      throw new AppError(404, 'Representante não encontrado');
    }
  }

  private async assertClientePj(clienteId: number): Promise<void> {
    const cliente = await clienteRepository.findById(clienteId);
    if (!cliente) {
      throw new AppError(404, 'Cliente não encontrado');
    }
    if (cliente.tipo !== CLIENTE_TIPO.PJ) {
      throw new AppError(409, 'Representantes só podem ser vinculados a clientes PJ');
    }
  }

  private async assertCpfAvailable(cpf: string, excludeId?: number): Promise<void> {
    const existing = await clienteRepresentanteRepository.findByCpf(cpf, excludeId);
    if (existing) {
      throw new AppError(409, 'CPF já cadastrado para outro representante');
    }
  }

  private async assertUserAvailableForRepresentante(
    userId: number,
    excludeRepresentanteId?: number,
  ): Promise<void> {
    const user = await userService.findById(userId);

    if (user.tipo !== USER_TIPO.CLIENTE) {
      throw new AppError(409, 'Usuário deve ser do tipo CLIENTE');
    }

    const linkedCliente = await clienteRepository.findByUserId(userId);
    if (linkedCliente) {
      throw new AppError(409, 'Usuário já vinculado a um cliente PF/PJ');
    }

    const linkedRep = await clienteRepresentanteRepository.findByUserId(userId, excludeRepresentanteId);
    if (linkedRep) {
      throw new AppError(409, 'Usuário já vinculado a outro representante');
    }
  }
}

export const clienteRepresentanteService = new ClienteRepresentanteService();
