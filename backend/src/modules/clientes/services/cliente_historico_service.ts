import { eventoRepository } from '../../eventos/repositories/evento_repository.js';
import { orcamentoRepository } from '../../orcamentos/repositories/orcamento_repository.js';
import { userActivityLogRepository } from '../../users/repositories/user_activity_log_repository.js';
import type {
  ClienteHistoricoAlteracaoCadastral,
  ClienteHistoricoEventoResumo,
  ClienteHistoricoPublic,
} from '../interfaces/cliente_historico_interface.js';
import { clienteRepresentanteRepository } from '../repositories/cliente_representante_repository.js';
import { clienteService } from './cliente_service.js';

const HISTORICO_ORCAMENTOS_LIMIT = 100;
const HISTORICO_EVENTOS_LIMIT = 100;

function toEventoResumo(evento: {
  id: number;
  orcamento_id: number;
  nome: string;
  status: string;
  data_inicio: Date;
  data_fim: Date;
}): ClienteHistoricoEventoResumo {
  return {
    id: evento.id,
    orcamento_id: evento.orcamento_id,
    nome: evento.nome,
    status: evento.status,
    data_inicio: evento.data_inicio.toISOString(),
    data_fim: evento.data_fim.toISOString(),
  };
}

export class ClienteHistoricoService {
  async getConsolidado(clienteId: number): Promise<ClienteHistoricoPublic> {
    await clienteService.findById(clienteId);

    const representantes = await clienteRepresentanteRepository.findByClienteId(clienteId);
    const representanteIds = representantes.map((item) => item.id);

    const [{ rows: orcamentos }, { rows: eventos }, activityLogs] = await Promise.all([
      orcamentoRepository.findAndCountAll(
        { cliente_id: clienteId },
        0,
        HISTORICO_ORCAMENTOS_LIMIT,
      ),
      eventoRepository.findAndCountAll({ cliente_id: clienteId }, 0, HISTORICO_EVENTOS_LIMIT),
      userActivityLogRepository.findCadastralForCliente(clienteId, representanteIds),
    ]);

    const alteracoes_cadastrais: ClienteHistoricoAlteracaoCadastral[] = activityLogs.map(
      (log) => ({
        id: log.id,
        acao: log.acao,
        entidade: log.entidade as ClienteHistoricoAlteracaoCadastral['entidade'],
        entidade_id: log.entidade_id,
        metadata: log.metadata,
        usuario: log.user,
        ocorrido_em: log.created_at ?? new Date(0),
      }),
    );

    return {
      cliente_id: clienteId,
      orcamentos,
      eventos: eventos.map(toEventoResumo),
      alteracoes_cadastrais,
    };
  }
}

export const clienteHistoricoService = new ClienteHistoricoService();
