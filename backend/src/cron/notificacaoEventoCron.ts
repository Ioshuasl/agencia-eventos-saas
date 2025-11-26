import cron from 'node-cron';
import { Op } from 'sequelize';
import { Evento, Promotora, TipoEvento, EventoPromotora, LancamentoFinanceiro, Cliente, Fornecedor } from '../models'; // Ajuste seus imports
import notificationService from '../services/NotificationService';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';
import { LancamentoStatusEnum } from '../enum/LancamentoStatusEnum';

export const initNotificacaoEventoCron = () => {
  console.log('⏰ Inicializando CRON de notificações de eventos...');

  // ===========================================================================
  // JOB 1: Diariamente às 18:00 - Resumo do dia seguinte
  // ===========================================================================
  cron.schedule('0 18 * * *', async () => {
    console.log('[CRON 18h] Verificando eventos de amanhã...');
    
    try {
      // Calcula o range do dia de AMANHÃ
      const hoje = new Date();
      const amanha = new Date(hoje);
      amanha.setDate(hoje.getDate() + 1);
      
      // Zera horas para pegar o dia inteiro (00:00:00 até 23:59:59)
      const inicioDia = new Date(amanha.setHours(0,0,0,0));
      const fimDia = new Date(amanha.setHours(23,59,59,999));

      const eventosAmanha = await Evento.findAll({
        where: {
          data_inicio: { [Op.between]: [inicioDia, fimDia] },
          status: EventoStatusEnum.Aprovado // Só notifica eventos confirmados
        },
        include: [
          { model: TipoEvento, as: 'tipo_evento' },
          { 
            model: EventoPromotora, 
            as: 'detalhesPromotoras',
            include: [{ model: Promotora, as: 'promotora' }]
          }
        ]
      });

      if (eventosAmanha.length > 0) {
        // 1. Notifica Equipe (Lista geral)
        await notificationService.notificarResumoAmanhaEquipe(eventosAmanha);

        // 2. Notifica cada Promotora Individualmente
        for (const evento of eventosAmanha) {
          if (evento.detalhesPromotoras) {
            for (const alocacao of evento.detalhesPromotoras) {
              if (alocacao.promotora) {
                await notificationService.notificarLembretePromotoraAmanha(evento, alocacao.promotora);
              }
            }
          }
        }
      } else {
        console.log('[CRON 18h] Nenhum evento encontrado para amanhã.');
      }

    } catch (error) {
      console.error('[CRON 18h] Erro:', error);
    }
  }, {
    timezone: "America/Sao_Paulo" // Importante definir o timezone
  });


  // ===========================================================================
  // JOB 2: A cada minuto - Checagem de 6h, 1h e Agora
  // ===========================================================================
  cron.schedule('* * * * *', async () => {
    // Para não sobrecarregar o banco, buscamos eventos que começam num futuro próximo (até 7h)
    // E filtramos na memória ou fazemos queries específicas. 
    // Aqui farei queries específicas por janela de tempo para ser preciso.
    
    const now = new Date();
    
    // Função auxiliar para calcular janela de 1 minuto (para bater com o cron)
    // Ex: Se agora é 14:00, evento deve ser 20:00 (6h depois).
    // Buscamos eventos entre 20:00:00 e 20:00:59
    const getWindow = (hoursToAdd: number) => {
      const start = new Date(now.getTime() + (hoursToAdd * 60 * 60 * 1000));
      start.setSeconds(0, 0); // Zera segundos
      const end = new Date(start);
      end.setSeconds(59, 999);
      return { start, end };
    };

    try {
      // JANELA 6 HORAS
      const win6h = getWindow(6);
      const eventos6h = await buscarEventosNaJanela(win6h.start, win6h.end);
      for (const ev of eventos6h) await notificationService.notificarContagemRegressiva(ev, '6h');

      // JANELA 1 HORA
      const win1h = getWindow(1);
      const eventos1h = await buscarEventosNaJanela(win1h.start, win1h.end);
      for (const ev of eventos1h) await notificationService.notificarContagemRegressiva(ev, '1h');

      // JANELA AGORA (0 HORAS)
      const winAgora = getWindow(0);
      const eventosAgora = await buscarEventosNaJanela(winAgora.start, winAgora.end);
      for (const ev of eventosAgora) await notificationService.notificarContagemRegressiva(ev, 'agora');

    } catch (error) {
      console.error('[CRON Minuto] Erro:', error);
    }
  });

  // ===========================================================================
  // JOB 3: Diariamente às 06:00 - Relatório Financeiro (Contas do Dia)
  // ===========================================================================
  cron.schedule('0 6 * * *', async () => {
    console.log('[CRON 06h] Verificando contas do dia...');

    try {
      // Define o range do dia de HOJE (00:00:00 até 23:59:59)
      const hoje = new Date();
      const inicioDia = new Date(hoje.setHours(0, 0, 0, 0));
      const fimDia = new Date(hoje.setHours(23, 59, 59, 999));

      // Busca lançamentos
      const contasDoDia = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: {
            [Op.between]: [inicioDia, fimDia]
          },
          status: LancamentoStatusEnum.Pendente // Apenas o que ainda não foi pago/recebido
        },
        order: [['valor', 'DESC']] // Ordena do maior valor para o menor
      });

      if (contasDoDia.length > 0) {
        await notificationService.notificarRelatorioDiarioFinanceiro(contasDoDia);
      } else {
        console.log('[CRON 06h] Nenhuma conta pendente para hoje.');
      }

    } catch (error) {
      console.error('[CRON 06h] Erro ao buscar financeiro:', error);
    }
  }, {
    timezone: "America/Sao_Paulo"
  });

  // ===========================================================================
  // JOB 4: Domingo às 19:00 - Relatório Semanal (Próxima Semana)
  // ===========================================================================
  cron.schedule('0 19 * * 0', async () => {
    console.log('[CRON Domingo 19h] Gerando previsão semanal...');

    try {
      const hoje = new Date();
      
      // Calcular Segunda-feira (Amanhã) 00:00:00
      const inicioSemana = new Date(hoje);
      inicioSemana.setDate(hoje.getDate() + 1); // Domingo + 1 = Segunda
      inicioSemana.setHours(0, 0, 0, 0);

      // Calcular Domingo da próxima semana 23:59:59
      const fimSemana = new Date(inicioSemana);
      fimSemana.setDate(inicioSemana.getDate() + 6); // Segunda + 6 = Domingo
      fimSemana.setHours(23, 59, 59, 999);

      // Busca lançamentos da semana
      const contasDaSemana = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: {
            [Op.between]: [inicioSemana, fimSemana]
          },
          status: LancamentoStatusEnum.Pendente 
        },
        order: [['data_vencimento', 'ASC']] // Ordena por data (cronológico)
      });

      if (contasDaSemana.length > 0) {
        await notificationService.notificarRelatorioSemanalFinanceiro(contasDaSemana, inicioSemana, fimSemana);
      } else {
        console.log('[CRON Domingo 19h] Nenhuma conta prevista para a próxima semana.');
      }

    } catch (error) {
      console.error('[CRON Domingo 19h] Erro ao buscar financeiro semanal:', error);
    }
  }, {
    timezone: "America/Sao_Paulo"
  });

  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON 08h] Verificando contas vencidas...');

    try {
      // Define "Hoje 00:00:00". Tudo que venceu ANTES disso está atrasado.
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const contasVencidas = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: {
            [Op.lt]: hoje // lt = Less Than (Menor que hoje)
          },
          status: LancamentoStatusEnum.Pendente 
        },
        include: [
          // Trazemos os dados das entidades para mostrar o nome na mensagem
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: Fornecedor, as: 'fornecedor', attributes: ['nome_fantasia', 'razao_social'] },
          { model: Promotora, as: 'promotora', attributes: ['nome'] }
        ],
        order: [['data_vencimento', 'ASC']] // As mais antigas primeiro (prioridade)
      });

      if (contasVencidas.length > 0) {
        await notificationService.notificarContasVencidas(contasVencidas);
      } else {
        console.log('[CRON 09h] Nenhuma conta vencida encontrada.');
      }

    } catch (error) {
      console.error('[CRON 09h] Erro ao buscar contas vencidas:', error);
    }
  }, {
    timezone: "America/Sao_Paulo"
  });
};

// Função auxiliar para buscar eventos (evita repetição de código)
async function buscarEventosNaJanela(start: Date, end: Date) {
  return await Evento.findAll({
    where: {
      data_inicio: { [Op.between]: [start, end] },
      status: EventoStatusEnum.Aprovado
    },
    include: [
      { model: TipoEvento, as: 'tipo_evento' },
      // Precisamos das promotoras para o aviso de 6h
      { 
        model: EventoPromotora, 
        as: 'detalhesPromotoras',
        include: [{ model: Promotora, as: 'promotora' }]
      }
    ]
  });
}