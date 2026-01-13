import cron from 'node-cron';
import { Op } from 'sequelize';
import { Evento, Promotora, TipoEvento, EventoPromotora, LancamentoFinanceiro, Cliente, Fornecedor, DiaTrabalhoPromotora, RegistroPonto } from '../models'; // Ajuste seus imports
import notificationService from '../services/NotificationService';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';
import { LancamentoStatusEnum } from '../enum/LancamentoStatusEnum';
import sequelize from '../config/database'; // Importa a instância do Sequelize
import { TipoRegistroEnum } from '../enum/TipoRegistroEnum';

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
      // 1. Lembretes de Início (Futuro - O que vai acontecer)
      // (Mantido do seu código anterior)
      const janelasFuturas: { tipo: '6h' | '1h' | 'agora'; offset: number }[] = [
        { tipo: '6h', offset: 6 }, { tipo: '1h', offset: 1 }, { tipo: 'agora', offset: 0 }
      ];

      for (const janela of janelasFuturas) {
        const diarias = await buscarDiariasNaJanela(janela.offset); // Sua função existente
        for (const d of diarias) {
          if (d.alocacao?.evento && d.alocacao?.promotora) {
            await notificationService.notificarContagemRegressiva(d.alocacao.evento, d.alocacao.promotora, janela.tipo, d.horario_inicio_previsto);
          }
        }
      }

      // 2. Auditoria de Atrasos (Passado - O que já deveria ter acontecido)
      // Verifica atrasos de 10 e 30 minutos na Entrada e Saída
      const janelasPassadas = [10, 30]; 

      for (const minutos of janelasPassadas) {
        // Verifica atraso na ENTRADA
        await verificarAtrasosPonto(minutos, 'Entrada');
        
        // Verifica atraso na SAÍDA
        await verificarAtrasosPonto(minutos, 'Saida');
      }

    } catch (error) {
      console.error('[CRON Minuto] Erro no processamento minuto a minuto:', error);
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

  // ===========================================================================
  // JOB FINANCEIRO UNIFICADO: 08:00 AM
  // Executa: Relatório do Dia, Avisos Preventivos (Amanhã) e Cobrança de Atrasados
  // ===========================================================================
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON 16:30] 🧪 TESTE: Iniciando rotinas financeiras...');

    try {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const amanha = new Date(hoje);
      amanha.setDate(hoje.getDate() + 1);

      const inicioHoje = new Date(hoje);
      const fimHoje = new Date(hoje);
      fimHoje.setHours(23, 59, 59, 999);

      // --- CORREÇÃO AQUI ---
      const includesFinanceiro = [
        { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
        // Agora busca apenas 'nome'
        { model: Fornecedor, as: 'fornecedor', attributes: ['nome'] }, 
        { model: Promotora, as: 'promotora', attributes: ['nome'] }
      ];
      // ---------------------

      // 1. RELATÓRIO DO DIA
      const contasDoDia = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: { [Op.between]: [inicioHoje, fimHoje] },
          status: LancamentoStatusEnum.Pendente
        },
        include: includesFinanceiro,
        order: [['valor', 'DESC']]
      });

      if (contasDoDia.length > 0) {
        console.log(`[CRON 16:30] Relatório do dia: ${contasDoDia.length} contas.`);
        await notificationService.notificarRelatorioDiarioFinanceiro(contasDoDia);
      }

      // 2. PREVENTIVO
      const inicioAmanha = new Date(amanha); inicioAmanha.setHours(0,0,0,0);
      const fimAmanha = new Date(amanha); fimAmanha.setHours(23,59,59,999);

      const contasAmanha = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: { [Op.between]: [inicioAmanha, fimAmanha] },
          status: LancamentoStatusEnum.Pendente
        },
        include: includesFinanceiro
      });

      if (contasAmanha.length > 0) {
        console.log(`[CRON 16:30] Preventivo: ${contasAmanha.length} avisos.`);
        await notificationService.notificarAvisosPreventivos(contasAmanha);
      }

      // 3. ATRASADOS
      const contasAtrasadas = await LancamentoFinanceiro.findAll({
        where: {
          data_vencimento: { [Op.lt]: hoje },
          status: LancamentoStatusEnum.Pendente
        },
        include: includesFinanceiro,
        order: [['data_vencimento', 'ASC']]
      });

      if (contasAtrasadas.length > 0) {
        console.log(`[CRON 16:30] Atrasados: ${contasAtrasadas.length} contas.`);
        await notificationService.notificarContasAtrasadas(contasAtrasadas);
      } else {
        console.log('[CRON 16:30] Nenhuma conta atrasada pendente.');
      }

    } catch (error) {
      console.error('[CRON 16:30] Erro crítico na rotina financeira:', error);
    }
  }, { timezone: "America/Sao_Paulo" });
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

async function verificarAtrasosPonto(minutosAtraso: number, tipo: 'Entrada' | 'Saida') {
  // Define o momento exato que deveria ter ocorrido o ponto (Agora - X minutos)
  const agora = new Date();
  const momentoAlvo = new Date(agora.getTime() - (minutosAtraso * 60 * 1000));
  
  const dataHojeStr = momentoAlvo.toISOString().split('T')[0];
  
  // Formata hora para HH:mm (ex: se agora é 10:10 e busco atraso de 10m, busco agendamentos das 10:00)
  const horaAlvoStr = momentoAlvo.toLocaleTimeString('pt-BR', { 
    hour: '2-digit', 
    minute: '2-digit', 
    hour12: false,
    timeZone: 'America/Sao_Paulo' 
  });

  // Define qual coluna do banco olhar baseada no tipo
  const colunaHorario = tipo === 'Entrada' ? 'horario_inicio_previsto' : 'horario_fim_previsto';

  // 1. Busca todas as escalas que deveriam ter acontecido nesse horário exato
  const escalasAlvo = await DiaTrabalhoPromotora.findAll({
    where: {
      data_trabalho: dataHojeStr,
      // Busca horarios que começam com a string HH:mm (ignorando segundos)
      [Op.and]: [
        sequelize.where(
          sequelize.cast(sequelize.col(colunaHorario), 'TEXT'),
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
            include: [{ model: TipoEvento, as: 'tipo_evento' }, { model: Cliente, as: 'cliente' }] 
          }
        ]
      }
    ]
  });

  if (escalasAlvo.length === 0) return;

  // 2. Para cada escala encontrada, verifica se EXISTE o registro de ponto correspondente
  const inicioDia = new Date(momentoAlvo); inicioDia.setHours(0,0,0,0);
  const fimDia = new Date(momentoAlvo); fimDia.setHours(23,59,59,999);

  for (const diaria of escalasAlvo) {
    if (!diaria.alocacao || !diaria.alocacao.promotora || !diaria.alocacao.evento) continue;

    const tipoRegistroBusca = tipo === 'Entrada' ? TipoRegistroEnum.Entrada : TipoRegistroEnum.Saida;

    const pontoExiste = await RegistroPonto.findOne({
      where: {
        promotora_id: diaria.alocacao.promotora.id,
        evento_id: diaria.alocacao.evento.id,
        tipo_registro: tipoRegistroBusca,
        // Garante que o ponto foi batido HOJE
        hora_registro: { [Op.between]: [inicioDia, fimDia] }
      }
    });

    // SE NÃO EXISTE PONTO -> Envia Alerta
    if (!pontoExiste) {
      await notificationService.notificarAtrasoPonto(diaria.alocacao, tipo, minutosAtraso);
    }
  }
}