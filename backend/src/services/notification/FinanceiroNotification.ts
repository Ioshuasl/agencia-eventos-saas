import { NotificationBase } from './NotificationBase';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';
import { LancamentoFinanceiro } from '../../models';
import { LancamentoTipoEnum } from '../../enum/LancamentoTipoEnum';

export class FinanceiroNotification extends NotificationBase {

  async notificarRelatorioDiarioFinanceiro(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (!nomeInstancia) return;

      const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      // --- Lógica de Recebimentos ---
      let textoReceber = "";
      let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          return `🟢 Receber. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      // --- Lógica de Pagamentos ---
      let textoPagar = "";
      let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          return `🔴 Pagar. - ${fmt(Number(l.valor))} - ${l.descricao}`;
        }).join('\n');
      }

      // --- Construção do Corpo da Mensagem ---
      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *CONTAS A RECEBER: ${fmt(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *CONTAS A PAGAR: ${fmt(totalPagar)}*\n${textoPagar}\n`;

      let msgFinal = "";

      // CASO 1: SEM MOVIMENTO
      if (lancamentos.length === 0) {
        const variaveis = { dataHoje: hoje };
        const mensagemPadrao = "*Relatório Diário* ☀️\nBom dia! Nenhuma conta vence hoje.";

        msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_DIARIO,
          'sem_movimento',
          variaveis,
          mensagemPadrao
        );
      }
      // CASO 2: COM MOVIMENTO (PADRÃO)
      else {
        const variaveis = {
          dataHoje: hoje,
          corpoRelatorio: corpoMensagem
        };

        const mensagemPadrao = `*Relatório Diário* ☀️\n ${corpoMensagem}`;

        msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_DIARIO,
          'padrao',
          variaveis,
          mensagemPadrao
        );
      }

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_DIARIO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro relatório financeiro diário: ${error.message}`);
    }
  }

  async notificarRelatorioSemanalFinanceiro(lancamentos: LancamentoFinanceiro[], inicio: Date, fim: Date) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
      if (!nomeInstancia) return;

      const fmtData = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
      const periodo = `${fmtData(inicio)} a ${fmtData(fim)}`;
      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);
      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);

      let textoReceber = ""; let totalReceber = 0;
      if (aReceber.length > 0) {
        textoReceber = aReceber.map(l => {
          totalReceber += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          return `🟢 ${fmtValor(Number(l.valor))} - ${l.descricao} (${dataVenc})`;
        }).join('\n');
      }

      let textoPagar = ""; let totalPagar = 0;
      if (aPagar.length > 0) {
        textoPagar = aPagar.map(l => {
          totalPagar += Number(l.valor);
          const dataVenc = l.data_vencimento ? fmtData(new Date(l.data_vencimento)) : 'S/D';
          return `🔴 ${fmtValor(Number(l.valor))} - ${l.descricao} (${dataVenc})`;
        }).join('\n');
      }

      let corpoMensagem = "";
      if (textoReceber) corpoMensagem += `\n💰 *CONTAS A RECEBER: ${fmtValor(totalReceber)}*\n${textoReceber}\n`;
      if (textoPagar) corpoMensagem += `\n💸 *CONTAS A PAGAR: ${fmtValor(totalPagar)}*\n${textoPagar}\n`;

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        periodo, // Disponível para uso: {{periodo}}
        corpoMensagem,
        totalReceber: fmtValor(totalReceber),
        totalPagar: fmtValor(totalPagar)
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*Previsão dessa semana*\n\n{{corpoMensagem}}`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.FINANCEIRO_SEMANAL,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_SEMANAL);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro relatório semanal: ${error.message}`);
    }
  }

  async notificarContasVencidas(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      if (!nomeInstancia) return;

      if (lancamentos.length === 0) return;

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
      const fmtData = (d: string | Date) => {
        if (!d) return 'S/D';
        return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
      };

      const listaVencidos = lancamentos.map(l => {
        const tipo = l.tipo === LancamentoTipoEnum.Receber ? 'Receber' : 'Pagar';
        const icone = l.tipo === LancamentoTipoEnum.Receber ? '🔵' : '🔴';

        let nomeEntidade = 'Outros';
        if (l.cliente) nomeEntidade = this.sanitizar(l.cliente.nome_fantasia);
        else if (l.fornecedor) nomeEntidade = this.sanitizar(l.fornecedor.nome);
        else if (l.promotora) nomeEntidade = this.sanitizar(l.promotora.nome);
        else if (l.descricao) nomeEntidade = l.descricao;

        return `${icone} [${tipo}] – ${fmtValor(Number(l.valor))} – ${nomeEntidade} – ${fmtData(l.data_vencimento!)}`;
      }).join('\n');

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        listaVencidos
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*Contas Vencidas* ⚠️\n\n\n{{listaVencidos}}.`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.CONTAS_VENCIDAS,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS (Mantido FINANCEIRO_DIARIO conforme seu snippet original)
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.CONTAS_VENCIDAS);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro contas vencidas: ${error.message}`);
    }
  }

  async notificarAvisosPreventivos(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
      if (!nomeInstancia) return;

      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      // --- BLOCO 1: CONTAS A PAGAR ---
      if (aPagar.length > 0) {
        let total = 0;
        const lista = aPagar.map(l => {
          total += Number(l.valor);
          // CORREÇÃO: l.fornecedor?.nome (removido nome_fantasia)
          const entidade = this.sanitizar(l.fornecedor?.nome || l.promotora?.nome || 'Outros');
          return `🔴 ${fmtValor(Number(l.valor))} - ${entidade} - ${l.descricao}`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `🔔 *Aviso*\n\nContas a PAGAR amanhã:\n\n{{lista}}\n\n💸 *Total Previsto: {{total}}*`;

        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO,
          'preventivo_pagar',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

      // --- BLOCO 2: CONTAS A RECEBER ---
      if (aReceber.length > 0) {
        let total = 0;
        const lista = aReceber.map(l => {
          total += Number(l.valor);
          const entidade = this.sanitizar(l.cliente?.nome_fantasia || 'Outros');
          return `🟢 ${fmtValor(Number(l.valor))} - ${entidade} - ${l.descricao}`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `🔔 *Aviso*\n\nValores a RECEBER amanhã:\n\n{{lista}}\n\n💰 *Total Previsto: {{total}}*`;

        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO,
          'preventivo_receber',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.FINANCEIRO_PREVENTIVO);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro avisos preventivos: ${error.message}`);
    }
  }

  async notificarContasAtrasadas(lancamentos: LancamentoFinanceiro[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
      if (!nomeInstancia) return;

      const aPagar = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
      const aReceber = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Receber);

      const fmtValor = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
      const fmtData = (d: any) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

      // --- BLOCO 1: CONTAS A PAGAR ATRASADAS ---
      if (aPagar.length > 0) {
        let total = 0;
        const lista = aPagar.map(l => {
          total += Number(l.valor);
          // CORREÇÃO: l.fornecedor?.nome (removido nome_fantasia)
          const entidade = this.sanitizar(l.fornecedor?.nome || l.promotora?.nome || 'Outros');
          return `🔥 ${fmtValor(Number(l.valor))} - ${entidade} (Venc: ${fmtData(l.data_vencimento)})`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `⚠️ Essas contas para pagar estão atrasadas\n\n{{lista}}\n\n💸 *Total em Atraso: {{total}}*\nPor favor, verifique o sistema.`;

        // Processar Template (Variante: 'atraso_pagar')
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS,
          'atraso_pagar',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

      // --- BLOCO 2: CONTAS A RECEBER ATRASADAS ---
      if (aReceber.length > 0) {
        let total = 0;
        const lista = aReceber.map(l => {
          total += Number(l.valor);
          const entidade = this.sanitizar(l.cliente?.nome_fantasia || 'Outros');
          return `⚠️ ${fmtValor(Number(l.valor))} - ${entidade} (Venc: ${fmtData(l.data_vencimento)})`;
        }).join('\n');

        const variaveis = {
          lista,
          total: fmtValor(total)
        };

        const mensagemPadrao = `⚠️ Essas contas para receber estão atrasadas\n\n{{lista}}\n\n💰 *Total Pendente: {{total}}*`;

        // Processar Template (Variante: 'atraso_receber')
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS,
          'atraso_receber',
          variaveis,
          mensagemPadrao
        );

        // 1. USUÁRIOS
        const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosUsers.length > 0) {
          await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        }

        // 2. GRUPOS
        const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ALERTA_CONTAS_ATRASADAS);
        if (destinatariosGrupos.length > 0) {
          await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro contas atrasadas: ${error.message}`);
    }
  }
}