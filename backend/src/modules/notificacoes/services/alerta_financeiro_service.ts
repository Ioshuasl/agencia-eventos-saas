import { AppError } from '../../../shared/utils/app_error.js';
import { configuracoesPublic } from '../../configuracoes/configuracoes_public.js';
import { INTEGRACAO_PROVEDOR } from '../../configuracoes/enum/integracao_provedor_enum.js';
import { financeiroPublic } from '../../financeiro/financeiro_public.js';
import type {
  AlertaFinanceiroExecutarOptions,
  AlertaFinanceiroExecutarResult,
  AlertaFinanceiroListResult,
  AlertaFinanceiroParcela,
  AlertaFinanceiroSaldoDevedor,
} from '../interfaces/alerta_financeiro_interface.js';
import { notificacoesPublic } from '../notificacoes_public.js';

const EVOLUTION_REQUIRED_KEYS = ['api_url', 'api_key', 'instance_name'] as const;
const DEFAULT_DIAS_ANTECEDENCIA = 7;

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatMoney(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export class AlertaFinanceiroService {
  async listPendencias(diasAntecedencia = DEFAULT_DIAS_ANTECEDENCIA): Promise<AlertaFinanceiroListResult> {
    const [parcelas, saldosDevedores] = await Promise.all([
      financeiroPublic.listParcelasAlerta(diasAntecedencia),
      financeiroPublic.listSaldosDevedoresPendentes(),
    ]);

    return this.buildResult(parcelas, saldosDevedores);
  }

  async executarAlertas(
    options: AlertaFinanceiroExecutarOptions = {},
  ): Promise<AlertaFinanceiroExecutarResult> {
    const dryRun = options.dry_run ?? false;
    const diasAntecedencia = options.dias_antecedencia ?? DEFAULT_DIAS_ANTECEDENCIA;
    const listResult = await this.listPendencias(diasAntecedencia);
    const totalAlertas =
      listResult.resumo.total_parcelas + listResult.resumo.total_saldos;

    if (!dryRun) {
      const telefone = options.telefone_destino?.trim();
      if (!telefone) {
        throw new AppError(400, 'telefone_destino é obrigatório quando dry_run=false');
      }

      await this.assertEvolutionConfigurada();

      if (totalAlertas === 0) {
        return { ...listResult, alertas_enviados: [], dry_run: false };
      }

      const mensagem = this.montarMensagemConsolidada(listResult);
      const resultado = await notificacoesPublic.sendTextMessage({
        telefone,
        mensagem,
      });

      return {
        ...listResult,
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

    if (totalAlertas === 0) {
      return { ...listResult, alertas_enviados: [], dry_run: true };
    }

    const mensagem = this.montarMensagemConsolidada(listResult);
    const telefone = options.telefone_destino ?? '';

    return {
      ...listResult,
      alertas_enviados: [{ telefone, mensagem, enviado: false }],
      dry_run: true,
    };
  }

  private buildResult(
    parcelas: AlertaFinanceiroParcela[],
    saldosDevedores: AlertaFinanceiroSaldoDevedor[],
  ): AlertaFinanceiroListResult {
    const valorTotalParcelas = roundMoney(parcelas.reduce((sum, item) => sum + item.valor, 0));
    const valorTotalSaldos = roundMoney(
      saldosDevedores.reduce((sum, item) => sum + item.saldo, 0),
    );

    return {
      alertas: {
        parcelas,
        saldos_devedores: saldosDevedores,
      },
      resumo: {
        total_parcelas: parcelas.length,
        total_saldos: saldosDevedores.length,
        valor_total_parcelas: valorTotalParcelas,
        valor_total_saldos: valorTotalSaldos,
      },
    };
  }

  private montarMensagemConsolidada(result: AlertaFinanceiroListResult): string {
    const linhas = ['💰 *Alertas financeiros Oppus*', ''];

    if (result.alertas.parcelas.length > 0) {
      linhas.push('📅 *Parcelas a vencer/vencidas*');
      for (const parcela of result.alertas.parcelas) {
        const evento = parcela.evento_nome ?? `Evento #${parcela.evento_id}`;
        const cliente = parcela.cliente_nome ? ` — ${parcela.cliente_nome}` : '';
        const statusLabel = parcela.status === 'vencido' ? 'vencida' : 'a vencer';
        linhas.push(
          `  • ${evento}${cliente}: ${formatMoney(parcela.valor)} (${statusLabel}, venc. ${parcela.vencimento})`,
        );
      }
      linhas.push('');
    }

    if (result.alertas.saldos_devedores.length > 0) {
      linhas.push('👥 *Saldos devedores — membros*');
      for (const saldo of result.alertas.saldos_devedores) {
        const membro = saldo.membro_nome ?? `Membro #${saldo.membro_id}`;
        const evento = saldo.evento_nome ?? `Evento #${saldo.evento_id}`;
        linhas.push(`  • ${membro} — ${evento}: ${formatMoney(saldo.saldo)} pendente`);
      }
      linhas.push('');
    }

    linhas.push(
      `Total: ${result.resumo.total_parcelas} parcela(s) · ${result.resumo.total_saldos} saldo(s) · ${formatMoney(result.resumo.valor_total_parcelas + result.resumo.valor_total_saldos)}.`,
    );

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

export const alertaFinanceiroService = new AlertaFinanceiroService();
