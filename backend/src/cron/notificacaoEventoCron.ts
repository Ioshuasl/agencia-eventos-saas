import cron from 'node-cron';
import { Op } from 'sequelize';
import { Evento, Promotora, TipoEvento, EventoPromotora, LancamentoFinanceiro, Cliente, Fornecedor, DiaTrabalhoPromotora } from '../models'; // Ajuste seus imports
import notificationService from '../services/NotificationService';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';
import { LancamentoStatusEnum } from '../enum/LancamentoStatusEnum';
import sequelize from '../config/database'; // Importa a instância do Sequelize

export const initNotificacaoEventoCron = () => {
  console.log('⏰ Inicializando CRON de notificações de eventos...');

  // ===========================================================================
  // JOB 1: Diariamente às 18:00 - Resumo do dia seguinte
  // ===========================================================================
  cron.schedule('0 18 * * *', async () => {
    console.log('[CRON 18h] Verificando eventos e escalas de amanhã...');

    try {
      // Data de "Amanhã" em string YYYY-MM-DD (compatível com DATEONLY do banco)
      const hoje = new Date();
      const amanha = new Date(hoje);
      amanha.setDate(hoje.getDate() + 1);
      const dataAmanhaStr = amanha.toISOString().split('T')[0];

      // 1. Busca Diárias de Trabalho agendadas para AMANHÃ
      const diariasAmanha = await DiaTrabalhoPromotora.findAll({
        where: {
          data_trabalho: dataAmanhaStr
        },
        include: [
          {
            model: EventoPromotora,
            as: 'alocacao', // Certifique-se que o alias no Model DiaTrabalhoPromotora é 'alocacao'
            include: [
              { model: Promotora, as: 'promotora' },
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
              {
                model: Evento,
                as: 'evento',
                where: { status: EventoStatusEnum.Aprovado }, // Só notifica se evento aprovado
                include: [{ model: TipoEvento, as: 'tipo_evento' }]
              }
            ]
          }
        ]
      });

      // 2. Busca Eventos que INICIAM amanhã (para o resumo da equipe)
      const inicioDia = new Date(amanha.setHours(0, 0, 0, 0));
      const fimDia = new Date(amanha.setHours(23, 59, 59, 999));

      const eventosIniciandoAmanha = await Evento.findAll({
        where: {
          data_inicio: { [Op.between]: [inicioDia, fimDia] },
          status: EventoStatusEnum.Aprovado
        },
        include: [{ model: TipoEvento, as: 'tipo_evento' }]
      });

      // --- EXECUÇÃO DAS NOTIFICAÇÕES ---

      // A. Notifica Equipe (Resumo Geral)
      if (eventosIniciandoAmanha.length > 0) {
        await notificationService.notificarResumoAmanhaEquipe(eventosIniciandoAmanha);
      } else {
        console.log('[CRON 18h] Nenhum evento *iniciando* amanhã.');
      }

      // B. Notifica Promotoras Individualmente (Escala Específica)
      if (diariasAmanha.length > 0) {
        console.log(`[CRON 18h] Enviando lembretes para ${diariasAmanha.length} escalas amanhã.`);

        for (const diaria of diariasAmanha) {
          const alocacao = diaria.alocacao; // Disponível via include
          if (alocacao && alocacao.promotora && alocacao.evento) {
            // Passa a DIÁRIA ESPECÍFICA para que o serviço pegue o horário previsto
            await notificationService.notificarLembretePromotoraAmanha(
              alocacao.evento,
              alocacao.promotora,
              diaria // Passamos a diária com horario_inicio_previsto
            );
          }
        }
      } else {
        console.log('[CRON 18h] Nenhuma escala de promotora para amanhã.');
      }

    } catch (error) {
      console.error('[CRON 18h] Erro:', error);
    }
  }, {
    timezone: "America/Sao_Paulo"
  });


  // ===========================================================================
  // JOB 2: A cada minuto - Lembretes de Horário (6h, 1h, Agora)
  // ===========================================================================
  cron.schedule('* * * * *', async () => {
    try {
      const janelas: { tipo: '6h' | '1h' | 'agora'; offset: number }[] = [
        { tipo: '6h', offset: 6 },
        { tipo: '1h', offset: 1 },
        { tipo: 'agora', offset: 0 }
      ];

      for (const janela of janelas) {
        const diarias = await buscarDiariasNaJanela(janela.offset);

        for (const d of diarias) {
          const alocacao = d.alocacao;
          if (alocacao?.evento && alocacao?.promotora) {
            await notificationService.notificarContagemRegressiva(
              alocacao.evento,
              alocacao.promotora,
              janela.tipo,
              d.horario_inicio_previsto
            );
          }
        }
      }
    } catch (error) {
      console.error('[CRON Minuto] Erro ao processar contagem regressiva:', error);
    }
  });

  // ===========================================================================
  // JOB 3: Diariamente às 06:00 - Financeiro Dia
  // ===========================================================================
  cron.schedule('0 6 * * *', async () => {
    // ... (Mantido igual ao original)
    console.log('[CRON 06h] Verificando contas do dia...');
    try {
      const hoje = new Date();
      const inicioDia = new Date(hoje.setHours(0, 0, 0, 0));
      const fimDia = new Date(hoje.setHours(23, 59, 59, 999));

      const contasDoDia = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: { [Op.between]: [inicioDia, fimDia] },
          status: LancamentoStatusEnum.Pendente
        },
        order: [['valor', 'DESC']]
      });

      if (contasDoDia.length > 0) {
        await notificationService.notificarRelatorioDiarioFinanceiro(contasDoDia);
      }
    } catch (error) {
      console.error('[CRON 06h] Erro financeiro:', error);
    }
  }, { timezone: "America/Sao_Paulo" });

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
      { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
      {
        model: EventoPromotora,
        as: 'detalhesPromotoras',
        include: [{ model: Promotora, as: 'promotora' }]
      }
    ]
  });
}

async function buscarDiariasNaJanela(horasAdicionais: number) {
  const agora = new Date();
  const alvo = new Date(agora.getTime() + (horasAdicionais * 60 * 60 * 1000));
  
  const dataAlvoStr = alvo.toISOString().split('T')[0];
  const horaAlvoStr = alvo.toLocaleTimeString('pt-BR', { 
    hour: '2-digit', 
    minute: '2-digit', 
    hour12: false,
    timeZone: 'America/Sao_Paulo' 
  });

  return await DiaTrabalhoPromotora.findAll({
    where: {
      data_trabalho: dataAlvoStr,
      // CORREÇÃO: Realiza o CAST da coluna TIME para TEXT para permitir o uso do LIKE
      [Op.and]: [
        sequelize.where(
          sequelize.cast(sequelize.col('horario_inicio_previsto'), 'TEXT'),
          { [Op.like]: `${horaAlvoStr}%` }
        )
      ]
    },
    include: [
      {
        model: EventoPromotora,
        as: 'alocacao',
        include: [
          { model: Promotora, as: 'promotora' },
          { 
            model: Evento, 
            as: 'evento', 
            where: { status: EventoStatusEnum.Aprovado },
            include: [
              { model: TipoEvento, as: 'tipo_evento' },
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] }
            ]
          }
        ]
      }
    ]
  });
}