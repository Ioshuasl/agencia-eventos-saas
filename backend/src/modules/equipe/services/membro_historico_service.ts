import { Evento } from '../../eventos/models/evento_model.js';
import { EventoMembro } from '../../eventos/models/evento_membro_model.js';
import type {
  MembroHistoricoEventoItem,
  MembroHistoricoPublic,
} from '../interfaces/membro_historico_interface.js';
import { diariaRepository } from '../repositories/diaria_repository.js';
import { pontoRepository } from '../repositories/ponto_repository.js';
import { membroService } from './membro_service.js';

function toEventoItem(row: InstanceType<typeof EventoMembro>): MembroHistoricoEventoItem {
  const plain = row.get({ plain: true }) as unknown as {
    id: number;
    evento_id: number;
    funcao_id: number;
    valor_diaria_base: number | string;
    status: MembroHistoricoEventoItem['status'];
    evento: {
      id: number;
      nome: string;
      status: string;
      data_inicio: Date;
      data_fim: Date;
    };
  };

  return {
    evento_membro_id: plain.id,
    evento_id: plain.evento_id,
    funcao_id: plain.funcao_id,
    valor_diaria_base: Number(plain.valor_diaria_base),
    status: plain.status,
    evento: {
      id: plain.evento.id,
      nome: plain.evento.nome,
      status: plain.evento.status,
      data_inicio: plain.evento.data_inicio.toISOString(),
      data_fim: plain.evento.data_fim.toISOString(),
    },
  };
}

export class MembroHistoricoService {
  async getConsolidado(membroId: number): Promise<MembroHistoricoPublic> {
    await membroService.findById(membroId);

    const [eventoMembros, diarias, pontos] = await Promise.all([
      EventoMembro.findAll({
        where: { membro_id: membroId },
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['id', 'nome', 'status', 'data_inicio', 'data_fim'],
            required: true,
          },
        ],
        order: [
          ['created_at', 'DESC'],
          ['id', 'DESC'],
        ],
      }),
      diariaRepository.findByMembroId(membroId, {}),
      pontoRepository.findByMembroId(membroId),
    ]);

    return {
      membro_id: membroId,
      eventos: eventoMembros.map(toEventoItem),
      diarias,
      pontos,
      // FIN-04 preencherá pagamentos vinculados ao membro
      pagamentos: [],
    };
  }
}

export const membroHistoricoService = new MembroHistoricoService();
