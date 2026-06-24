import { AppError } from '../../../shared/utils/app_error.js';
import { configuracoesPublic } from '../../configuracoes/configuracoes_public.js';
import { INTEGRACAO_PROVEDOR } from '../../configuracoes/enum/integracao_provedor_enum.js';
import { checklistPublic } from '../../checklist/checklist_public.js';
import {
  equipePublic,
  PONTO_TIPO,
  type PontoAttributes,
  type PontoTipo,
} from '../../equipe/equipe_public.js';
import { eventosPublic } from '../../eventos/eventos_public.js';
import type {
  AlertaOperacionalExecutarOptions,
  AlertaOperacionalExecutarResult,
  AlertaOperacionalListResult,
  AlertaOperacionalPendencia,
  AlertaOperacionalPendenciaChecklist,
  AlertaOperacionalPendenciaDiaria,
} from '../interfaces/alerta_operacional_interface.js';
import { notificacoesPublic } from '../notificacoes_public.js';

const EVOLUTION_REQUIRED_KEYS = ['api_url', 'api_key', 'instance_name'] as const;

export class AlertaOperacionalService {
  async listPendencias(): Promise<AlertaOperacionalListResult> {
    const eventos = await eventosPublic.listEmAndamento();
    const pendencias: AlertaOperacionalPendencia[] = [];

    for (const evento of eventos) {
      const eventoPendencias = await this.detectarPendenciasEvento(evento.id, evento.nome);
      pendencias.push(...eventoPendencias);
    }

    return {
      pendencias,
      total_eventos_analisados: eventos.length,
    };
  }

  async executarAlertas(
    options: AlertaOperacionalExecutarOptions = {},
  ): Promise<AlertaOperacionalExecutarResult> {
    const dryRun = options.dry_run ?? false;
    const { pendencias } = await this.listPendencias();

    if (!dryRun) {
      const telefone = options.telefone_destino?.trim();
      if (!telefone) {
        throw new AppError(400, 'telefone_destino é obrigatório quando dry_run=false');
      }

      await this.assertEvolutionConfigurada();

      if (pendencias.length === 0) {
        return { pendencias, alertas_enviados: [], dry_run: false };
      }

      const mensagem = this.montarMensagemConsolidada(pendencias);
      const resultado = await notificacoesPublic.sendTextMessage({
        telefone,
        mensagem,
      });

      return {
        pendencias,
        alertas_enviados: [
          {
            telefone: resultado.telefone,
            mensagem,
            enviado: resultado.enviado,
          },
        ],
        dry_run: false,
      };
    }

    if (pendencias.length === 0) {
      return { pendencias, alertas_enviados: [], dry_run: true };
    }

    const mensagem = this.montarMensagemConsolidada(pendencias);
    const telefone = options.telefone_destino ?? '';

    return {
      pendencias,
      alertas_enviados: [{ telefone, mensagem, enviado: false }],
      dry_run: true,
    };
  }

  private async detectarPendenciasEvento(
    eventoId: number,
    eventoNome: string,
  ): Promise<AlertaOperacionalPendencia[]> {
    const pendencias: AlertaOperacionalPendencia[] = [];

    const diarias = await equipePublic.listDiariasByEventoId(eventoId);
    for (const diaria of diarias) {
      const pontos = await equipePublic.listPontosByDiariaId(diaria.id);
      const diariaPendencia = this.detectarPendenciaDiaria(eventoId, eventoNome, diaria.id, pontos);
      if (diariaPendencia) {
        pendencias.push(diariaPendencia);
      }
    }

    const checklists = await checklistPublic.listByEventoId(eventoId);
    for (const checklist of checklists) {
      if (checklist.resumo.pendentes > 0) {
        pendencias.push({
          tipo: 'checklist_itens_pendentes',
          evento_id: eventoId,
          evento_nome: eventoNome,
          checklist_id: checklist.id,
          checklist_nome: checklist.nome,
          pendentes: checklist.resumo.pendentes,
        } satisfies AlertaOperacionalPendenciaChecklist);
      }
    }

    return pendencias;
  }

  private detectarPendenciaDiaria(
    eventoId: number,
    eventoNome: string,
    diariaId: number,
    pontos: PontoAttributes[],
  ): AlertaOperacionalPendenciaDiaria | null {
    const tipos = pontos.map((ponto) => ponto.tipo);
    const has = (tipo: PontoTipo) => tipos.includes(tipo);

    if (!has(PONTO_TIPO.SAIDA)) {
      return {
        tipo: 'diaria_sem_saida',
        evento_id: eventoId,
        evento_nome: eventoNome,
        diaria_id: diariaId,
        motivo: 'Diária sem ponto de saída registrado',
      };
    }

    if (!has(PONTO_TIPO.ENTRADA)) {
      return {
        tipo: 'diaria_pontos_incompletos',
        evento_id: eventoId,
        evento_nome: eventoNome,
        diaria_id: diariaId,
        motivo: 'Diária sem ponto de entrada registrado',
      };
    }

    if (has(PONTO_TIPO.INTERVALO_INICIO) && !has(PONTO_TIPO.INTERVALO_FIM)) {
      return {
        tipo: 'diaria_pontos_incompletos',
        evento_id: eventoId,
        evento_nome: eventoNome,
        diaria_id: diariaId,
        motivo: 'Intervalo iniciado sem registro de fim',
      };
    }

    return null;
  }

  private montarMensagemConsolidada(pendencias: AlertaOperacionalPendencia[]): string {
    const linhas = ['⚠️ *Alertas operacionais Oppus*', ''];

    const porEvento = new Map<number, AlertaOperacionalPendencia[]>();
    for (const pendencia of pendencias) {
      const grupo = porEvento.get(pendencia.evento_id) ?? [];
      grupo.push(pendencia);
      porEvento.set(pendencia.evento_id, grupo);
    }

    for (const [, grupo] of porEvento) {
      const primeiro = grupo[0];
      linhas.push(`📍 *${primeiro.evento_nome}* (evento #${primeiro.evento_id})`);

      for (const pendencia of grupo) {
        if (pendencia.tipo === 'checklist_itens_pendentes') {
          linhas.push(
            `  • Checklist "${pendencia.checklist_nome}": ${pendencia.pendentes} item(ns) pendente(s)`,
          );
        } else {
          linhas.push(`  • Diária #${pendencia.diaria_id}: ${pendencia.motivo}`);
        }
      }

      linhas.push('');
    }

    linhas.push(`Total: ${pendencias.length} pendência(s) em ${porEvento.size} evento(s).`);
    return linhas.join('\n').trim();
  }

  private async assertEvolutionConfigurada(): Promise<void> {
    const ativo = await configuracoesPublic.isProvedorAtivo(INTEGRACAO_PROVEDOR.EVOLUTION);
    if (!ativo) {
      throw new AppError(503, 'Integração Evolution WhatsApp não está ativa ou configurada');
    }

    const chaves = await configuracoesPublic.getDecryptedMap(INTEGRACAO_PROVEDOR.EVOLUTION);
    const missing = EVOLUTION_REQUIRED_KEYS.filter((key) => !chaves[key]?.trim());

    if (missing.length > 0) {
      throw new AppError(
        503,
        `Integração Evolution incompleta — chaves obrigatórias ausentes: ${missing.join(', ')}`,
      );
    }
  }
}

export const alertaOperacionalService = new AlertaOperacionalService();
