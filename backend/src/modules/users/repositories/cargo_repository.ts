import { Op } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import type {
  CargoAttributes,
  CreateCargoInput,
  ListCargosFilters,
  UpdateCargoInput,
} from '../interfaces/cargo_interface.js';
import { Cargo } from '../models/cargo_model.js';
import { UsuarioAdmin } from '../models/usuario_admin_model.js';

function toAttributes(row: InstanceType<typeof Cargo>): CargoAttributes {
  return row.get({ plain: true }) as CargoAttributes;
}

export class CargoRepository {
  async create(data: CreateCargoInput): Promise<CargoAttributes> {
    const row = await Cargo.create({ nome: data.nome.trim() });
    return toAttributes(row);
  }

  async findById(id: number): Promise<CargoAttributes | null> {
    const row = await Cargo.findByPk(id);
    return row ? toAttributes(row) : null;
  }

  async findByNome(nome: string, excludeId?: number): Promise<CargoAttributes | null> {
    const normalized = nome.trim();
    const where: Record<string, unknown> = {
      [Op.and]: sequelize.where(
        sequelize.fn('lower', sequelize.col('nome')),
        normalized.toLowerCase(),
      ),
    };
    if (excludeId !== undefined) {
      where.id = { [Op.ne]: excludeId };
    }
    const row = await Cargo.findOne({ where });
    return row ? toAttributes(row) : null;
  }

  async update(id: number, data: UpdateCargoInput): Promise<CargoAttributes | null> {
    const row = await Cargo.findByPk(id);
    if (!row) return null;
    const payload = { ...data };
    if (payload.nome !== undefined) {
      payload.nome = payload.nome.trim();
    }
    await row.update(payload);
    return toAttributes(row);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await Cargo.destroy({ where: { id } });
    return deleted > 0;
  }

  async countLinkedAdmins(cargoId: number): Promise<number> {
    return UsuarioAdmin.count({ where: { cargo_id: cargoId } });
  }

  async findAndCountAll(
    filters: ListCargosFilters,
    offset: number,
    limit: number,
  ): Promise<{ rows: CargoAttributes[]; count: number }> {
    const where: Record<string, unknown> = {};
    if (filters.search) {
      const term = `%${filters.search.trim().toLowerCase()}%`;
      where[Op.and as unknown as string] = sequelize.where(
        sequelize.fn('lower', sequelize.col('nome')),
        { [Op.like]: term },
      );
    }

    const { rows, count } = await Cargo.findAndCountAll({
      where,
      offset,
      limit,
      order: [['nome', 'ASC']],
    });

    return { rows: rows.map(toAttributes), count };
  }
}

export const cargoRepository = new CargoRepository();
