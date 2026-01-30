import { NotificationBase } from './NotificationBase';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';
import { Transaction } from 'sequelize';
import { Evento, Promotora, EventoPromotora, DiaTrabalhoPromotora, TipoEvento, Cliente, Uniforme } from '../../models';

export class PromotoraNotification extends NotificationBase {

  async notificarPromotoraPreSelecionada(
    eventoId: number,
    promotoraId: number,
    options?: { transaction?: Transaction }
  ) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      if (!nomeInstancia) {
        console.error(`[DEBUG] Nenhuma instância encontrada para ${TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA}`);
        return;
      }

      const alocacao = await EventoPromotora.findOne({
        where: { evento_id: eventoId, promotora_id: promotoraId },
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['codigo', 'data_inicio'],
            include: [
              { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] }
            ]
          },
          { model: Promotora, as: 'promotora', attributes: ['nome', 'telefone'] },
          { model: Uniforme, as: 'uniforme' },
          {
            model: DiaTrabalhoPromotora,
            as: 'diarias',
            attributes: ['data_trabalho', 'cache_dia', 'horario_inicio_previsto', 'horario_fim_previsto'],
            order: [['data_trabalho', 'ASC']]
          }
        ],
        transaction: options?.transaction
      });

      if (!alocacao || !alocacao.evento || !alocacao.promotora) return;

      const { promotora, evento, uniforme, diarias } = alocacao;

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      // --- Lógica Dinâmica do Uniforme ---
      let textoUniforme = "";
      if (uniforme) {
        const partes = [];
        if (uniforme.parte_superior) partes.push(`Superior: ${uniforme.parte_superior}`);
        if (uniforme.parte_inferior) partes.push(`Inferior: ${uniforme.parte_inferior}`);
        if (uniforme.calcados) partes.push(`Calçados: ${uniforme.calcados}`);
        if (uniforme.beleza_acessorios) partes.push(`Acessórios: ${uniforme.beleza_acessorios}`);

        if (partes.length > 0) {
          textoUniforme = `Uniforme: ${partes.join(', ')}`;
        }
      }

      // --- Formatação das Datas ---
      let listaDatas = "Datas a definir";
      if (diarias && diarias.length > 0) {
        listaDatas = diarias.map(dia => {
          const dataObj = new Date(dia.data_trabalho);
          const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(dia.cache_dia));

          const inicio = String(dia.horario_inicio_previsto).substring(0, 5);
          const fim = String(dia.horario_fim_previsto).substring(0, 5);

          return `• ${diaFormatado} (${inicio} - ${fim}): ${valorFormatado}`;
        }).join('\n');
      }

      const linkConfirmacao = this.baseUrlFrontend;

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        listaDatas,
        textoUniforme,
        linkConfirmacao
      };

      // =======================================================================
      // CANAL 1: AVISO PARA EQUIPE INTERNA (Users + Grupos)
      // =======================================================================

      const msgEquipePadrao = `ℹ️ *Aviso*: A promotora *{{promotoraNome}}* foi pré-selecionada para o evento *{{clienteNome}}* – {{tipoEventoNome}}.`;

      // Busca Template Variante 'equipe'
      const msgEquipeFinal = await this.processarMensagem(
        TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA,
        'equipe',
        variaveis,
        msgEquipePadrao
      );

      // Envio Equipe -> Users
      const destUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      if (destUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destUsers, msgEquipeFinal);
      }

      // Envio Equipe -> Grupos
      const destGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
      if (destGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destGrupos, msgEquipeFinal);
      }

      // =======================================================================
      // CANAL 2: CONVITE PARA PROMOTORA (Pessoal)
      // =======================================================================

      if (promotora.telefone) {
        const blocoUniforme = textoUniforme ? `\n\n{{textoUniforme}}` : '';
        const mensagemPadrao =
`Olá {{promotoraNome}}, você foi selecionada para participar do evento *{{clienteNome}} – {{tipoEventoNome}}* nos dias

{{listaDatas}}${blocoUniforme}

confirme sua presença no link: {{linkConfirmacao}}`;

        // Busca Template Variante 'padrao'
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA,
          'padrao',
          variaveis,
          mensagemPadrao
        );

        console.log(`[Notification] Enviando convite para Promotora ${promotoraNome} via ${nomeInstancia}`);
        await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);

        if (uniforme?.foto_url) {
          await this.whatsapp.sendMedia(nomeInstancia, promotora.telefone, {
            mediatype: "image",
            mimetype: "image/jpeg",
            media: uniforme.foto_url,
            caption: "Foto do uniforme."
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar promotora ${promotoraId}:`, error.message);
    }
  }

  async notificarAlteracaoEscalaPromotora(
      eventoId: number,
      promotoraId: number,
      options?: { transaction?: Transaction }
    ) {
      try {
        let nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ESCALA_ALTERADA);
  
        if (!nomeInstancia) {
          nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_PRE_SELECIONADA);
        }
  
        if (!nomeInstancia) return;
  
        const alocacao = await EventoPromotora.findOne({
          where: { evento_id: eventoId, promotora_id: promotoraId },
          include: [
            {
              model: Evento,
              as: 'evento',
              attributes: ['codigo'],
              include: [
                { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
                { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] }
              ]
            },
            { model: Promotora, as: 'promotora', attributes: ['nome', 'telefone'] },
            { model: Uniforme, as: 'uniforme' },
            {
              model: DiaTrabalhoPromotora,
              as: 'diarias',
              attributes: ['data_trabalho', 'cache_dia', 'horario_inicio_previsto', 'horario_fim_previsto'],
              order: [['data_trabalho', 'ASC']]
            }
          ],
          transaction: options?.transaction
        });
  
        if (!alocacao || !alocacao.evento || !alocacao.promotora) return;
  
        const { evento, promotora, uniforme, diarias } = alocacao;
        const promotoraNome = this.sanitizar(promotora.nome);
        const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
        const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);
  
        // --- Lógica Dinâmica do Uniforme (Mesmo Padrão) ---
        let textoUniforme = "";
        if (uniforme) {
          const partes = [];
          if (uniforme.parte_superior) partes.push(`Superior: ${uniforme.parte_superior}`);
          if (uniforme.parte_inferior) partes.push(`Inferior: ${uniforme.parte_inferior}`);
          if (uniforme.calcados) partes.push(`Calçados: ${uniforme.calcados}`);
          if (uniforme.beleza_acessorios) partes.push(`Acessórios: ${uniforme.beleza_acessorios}`);
  
          if (partes.length > 0) {
            textoUniforme = `Uniforme: ${partes.join(', ')}`;
          }
        }
  
        // --- Lista de Datas ---
        let listaDatas = "Escala removida ou indefinida.";
        if (diarias && diarias.length > 0) {
          listaDatas = diarias.map(dia => {
            const dataObj = new Date(dia.data_trabalho);
            const diaFormatado = dataObj.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
            const inicio = String(dia.horario_inicio_previsto || '00:00').substring(0, 5);
            const fim = String(dia.horario_fim_previsto || '00:00').substring(0, 5);
            const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(dia.cache_dia));
  
            return `• ${diaFormatado} (${inicio} - ${fim}): ${valorFormatado}`;
          }).join('\n');
        }
  
        // 1. Preparar Variáveis para o Template
        const variaveis = {
          promotoraNome,
          clienteNome,
          tipoEventoNome,
          listaDatas,
          textoUniforme
        };
  
        // 2. Mensagem Padrão (Fallback)
        // Nota: Mantive a estrutura original. Caso queira o blocoUniforme com quebras de linha condicionais perfeitas, 
        // recomenda-se ajustar isso dentro do conteúdo do template no banco ou aceitar o padrão abaixo.
        const mensagemPadrao =
  `Teve uma alteração na sua escala do evento *{{clienteNome}} – {{tipoEventoNome}}*. Essas são as novas datas:
          
  {{listaDatas}}
  
  {{textoUniforme}}`;
  
        // 3. Processar Template (Busca no banco ou usa fallback)
        const msgFinal = await this.processarMensagem(
          TipoNotificacaoEnum.ESCALA_ALTERADA,
          'padrao',
          variaveis,
          mensagemPadrao
        );
  
        console.log(`[Notification] Enviando aviso de alteração para ${promotoraNome}`);
        await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);
  
        if (uniforme?.foto_url) {
          await this.whatsapp.sendMedia(nomeInstancia, promotora.telefone, {
            mediatype: "image",
            mimetype: "image/jpeg",
            media: uniforme.foto_url,
            caption: "Foto do uniforme."
          });
        }
  
      } catch (error: any) {
        console.error(`[Notification] Erro ao notificar alteração para promotora ${promotoraId}:`, error.message);
      }
    }

  async notificarLembretePromotoraAmanha(evento: Evento, promotora: Promotora, diaria: DiaTrabalhoPromotora) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA);
      if (!nomeInstancia) return;

      // Verificação de segurança para o telefone (boa prática)
      if (!promotora.telefone) return;

      const inicio = String(diaria.horario_inicio_previsto).substring(0, 5);
      const fim = String(diaria.horario_fim_previsto).substring(0, 5);

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      // 1. Preparar Variáveis
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        horarioInicio: inicio,
        horarioFim: fim
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
        `Olá {{promotoraNome}}, lembrando que amanhã você vai participar do evento *{{clienteNome}}* – {{tipoEventoNome}} das *{{horarioInicio}} às {{horarioFim}}*`;

      // 3. Processar Template
      // Usamos uma variante específica ('promotora_lembrete') para não conflitar com o resumo da equipe
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.PROMOTORA_LEMBRETE_AMANHA,
        'promotora_lembrete',
        variaveis,
        mensagemPadrao
      );

      await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgFinal);

    } catch (error: any) {
      console.error(`[Notification] Erro ao lembrar promotora ${promotora.nome}: ${error.message}`);
    }
  }

  async notificarContagemRegressiva(
    evento: Evento,
    promotora: Promotora,
    tipo: '6h' | '1h' | 'agora',
    horaInicio: string
  ) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA);
      if (!nomeInstancia) return;

      const horaFormatada = horaInicio.substring(0, 5);

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const nomeEventoStr = `*${clienteNome}* – ${tipoEventoNome}`;

      let tempoStr = "";
      if (tipo === '6h') tempoStr = "6 horas";
      else if (tipo === '1h') tempoStr = "1 hora";
      else tempoStr = "agora";

      // 1. Preparar Variáveis Comuns
      const variaveisBase = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        nomeEventoStr, // Passamos a string formatada para facilitar o fallback
        horaInicio: horaFormatada,
        linkApp: this.baseUrlFrontend
      };

      // =======================================================================
      // CANAL 1: EQUIPE (Users + Grupos)
      // =======================================================================
      
      // Ajuste específico do texto de tempo para a equipe ("instantes" vs "agora")
      const variaveisEquipe = {
        ...variaveisBase,
        tempoRestante: tipo === 'agora' ? 'instantes' : tempoStr
      };

      const mensagemEquipePadrao = 
        `⏰ *Aviso*: A promotora *{{promotoraNome}}* vai começar a diária do evento {{nomeEventoStr}} em {{tempoRestante}} (às {{horaInicio}}).`;

      // Variante: 'equipe'
      const msgEquipeFinal = await this.processarMensagem(
        TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA,
        'equipe',
        variaveisEquipe,
        mensagemEquipePadrao
      );

      // Envio EQUIPE -> USUÁRIOS
      const destinatariosEquipe = await this.buscarDestinatarios(TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA);
      if (destinatariosEquipe.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosEquipe, msgEquipeFinal);
      }

      // Envio EQUIPE -> GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgEquipeFinal);
      }

      // =======================================================================
      // CANAL 2: PROMOTORA (Individual)
      // =======================================================================

      if (promotora.telefone) {
        // Ajuste específico do texto de tempo para a promotora
        const variaveisPromotora = {
            ...variaveisBase,
            tempoRestante: tempoStr
        };

        // Define variante e mensagem padrão baseado no tipo
        let variantePromotora = 'promotora_lembrete';
        let mensagemPromotoraPadrao = `⏰ Olá *{{promotoraNome}}*, lembrando que seu turno na ação {{nomeEventoStr}} começa em {{tempoRestante}}`;

        if (tipo === 'agora') {
          variantePromotora = 'promotora_agora';
          mensagemPromotoraPadrao = 
`🔴 Olá *{{promotoraNome}}*, o seu turno na ação {{nomeEventoStr}} vai começar agora.

Não se esqueça de:
- registrar o ponto de entrada e tirar uma selfie
- preencher os formulários 
- registrar os descontos ou gasto extra se tiver
- registrar o ponto de saída

Acesse pelo link: {{linkApp}}`;
        }

        const msgPromotoraFinal = await this.processarMensagem(
          TipoNotificacaoEnum.PROMOTORA_CONTAGEM_REGRESSIVA,
          variantePromotora,
          variaveisPromotora,
          mensagemPromotoraPadrao
        );

        await this.whatsapp.sendText(nomeInstancia, promotora.telefone, msgPromotoraFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro no lembrete ${tipo} para ${promotora.nome}: ${error.message}`);
    }
  }
}