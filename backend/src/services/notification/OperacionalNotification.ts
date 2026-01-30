import { NotificationBase } from './NotificationBase';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';
import { Transaction } from 'sequelize';
import { Evento, Promotora, EventoPromotora, RegistroPonto, AjusteDiaria, TipoEvento, Cliente, Uniforme, DiaTrabalhoPromotora, EventoFornecedor, Fornecedor } from '../../models';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';
import { AjusteDiariaTipoEnum } from '../../enum/AjusteDiariaTipoEnum';
import pdfService from '../PdfService';
import { FornecedorInterface } from '../../interfaces/Fornecedor/FornecedorInterface';

export class OperacionalNotification extends NotificationBase {

  async notificarResumoAmanhaEquipe(eventos: Evento[]) {
    if (eventos.length === 0) return;

    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (!nomeInstancia) return;

      const listaEventos = eventos.map(ev => {
        const cliente = this.sanitizar(ev.cliente?.nome_fantasia);
        const tipo = this.sanitizar(ev.tipo_evento?.nome);
        return `• ${cliente} – ${tipo}`;
      }).join('\n');

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        listaEventos,
        totalEventos: eventos.length // Disponibilizei o total caso queira usar no template futuro
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*Eventos de Amanhã:*\n\n{{listaEventos}}`;

      // 3. Processar Template (Busca no banco ou usa fallback)
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 4. Envio para USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 5. Envio para GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.RESUMO_AMANHA_EQUIPE);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }
    } catch (error: any) {
      console.error(`[Notification] Erro ao enviar resumo equipe: ${error.message}`);
    }
  }

  async notificarRegistroPonto(registroId: number, options?: { transaction?: Transaction }) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (!nomeInstancia) return;

      const registro = await RegistroPonto.findByPk(registroId, {
        include: [
          {
            model: Evento,
            as: 'evento',
            attributes: ['id'],
            include: [
              { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
              { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
            ]
          },
          { model: Promotora, as: 'promotora', attributes: ['nome'] },
          { model: Evento, as: 'evento', attributes: ['codigo'] }
        ],
        transaction: options?.transaction
      });

      if (!registro || !registro.promotora || !registro.evento) return;

      const hora = new Date(registro.hora_registro).toLocaleTimeString('pt-BR', {
        hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo'
      });

      const promotoraNome = this.sanitizar(registro.promotora.nome);
      const clienteNome = this.sanitizar(registro.evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(registro.evento.tipo_evento?.nome);

      let acaoDescricao = "";
      let titulo = "";

      switch (registro.tipo_registro) {
        case TipoRegistroEnum.Entrada:
          titulo = "Check-in Realizado ✅"; acaoDescricao = "bateu o ponto de entrada"; break;
        case TipoRegistroEnum.Saida:
          titulo = "Check-out Realizado 🏁"; acaoDescricao = "bateu o ponto de saída"; break;
        case TipoRegistroEnum.InicioIntervalo:
          titulo = "Pausa Iniciada ⏸️"; acaoDescricao = "saiu para intervalo no evento"; break;
        case TipoRegistroEnum.FimIntervalo:
          titulo = "Retorno de Pausa ▶️"; acaoDescricao = "retornou do intervalo no evento"; break;
        default:
          titulo = "Registro de Ponto 📍"; acaoDescricao = "registrou ponto no evento";
      }

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        horaRegistro: hora,
        tituloAcao: titulo,
        descricaoAcao: acaoDescricao
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao = `*{{tituloAcao}}*\nPromotora *{{promotoraNome}}* {{descricaoAcao}} na ação {{clienteNome}}* – {{tipoEventoNome}} às {{horaRegistro}}.`;

      // 3. Processar Template (Variante: 'padrao')
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.REGISTRO_PONTO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 4. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        if (registro.tipo_registro === TipoRegistroEnum.Entrada && registro.foto_url) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: registro.foto_url
          });
        }
      }

      // 5. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.REGISTRO_PONTO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        if (registro.tipo_registro === TipoRegistroEnum.Entrada && registro.foto_url) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: registro.foto_url
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar ponto: ${error.message}`);
    }
  }
  
  async notificarAtrasoPonto(
    alocacao: EventoPromotora,
    tipoPonto: 'Entrada' | 'Saida',
    minutosAtraso: number
  ) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.ALERTA_ATRASO_PONTO);
      if (!nomeInstancia) return;

      const promotoraNome = this.sanitizar(alocacao.promotora?.nome || 'Promotora');
      const clienteNome = this.sanitizar(alocacao.evento?.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(alocacao.evento?.tipo_evento?.nome);
      const eventoNome = `${clienteNome} - ${tipoEventoNome}`;

      const emoji = minutosAtraso === 30 ? '🚨' : '⚠️'; // 30 min é mais crítico

      // Define a ação esperada
      const acao = tipoPonto === 'Entrada' ? 'realizar o Check-in' : 'realizar o Check-out';

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        eventoNome,
        minutosAtraso,
        emoji,
        tipoPonto,
        acao // Ex: "realizar o Check-in"
      };

      // 2. Mensagem Padrão (Fallback)
      // Ajustado para usar a variável {{acao}}, corrigindo o texto fixo "ponto de entrada" do original
      const mensagemPadrao =
        `{{emoji}} A promotora *{{promotoraNome}}* ainda não realizou a ação de {{acao}} na ação {{eventoNome}}, está *{{minutosAtraso}} minutos* atrasada, pode verificar com ela por favor.`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.ALERTA_ATRASO_PONTO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      console.log(`[Notification] Enviando alerta de atraso (${minutosAtraso}min - ${tipoPonto}) para ${promotoraNome}`);

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.ALERTA_ATRASO_PONTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.ALERTA_ATRASO_PONTO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar atraso de ponto: ${error.message}`);
    }
  }

  async notificarNovoAjusteDiaria(ajusteId: number) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.AJUSTE_DIARIA);
      if (!nomeInstancia) return;

      const ajuste = await AjusteDiaria.findByPk(ajusteId, {
        include: [
          {
            model: DiaTrabalhoPromotora,
            as: 'dia_trabalho',
            include: [{
              model: EventoPromotora,
              as: 'alocacao',
              include: [
                { model: Promotora, as: 'promotora', attributes: ['nome'] },
                {
                  model: Evento,
                  as: 'evento',
                  include: [
                    { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
                    { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
                  ]
                }
              ]
            }]
          }
        ]
      });

      if (!ajuste || !(ajuste as any).dia_trabalho?.alocacao) return;

      const { promotora, evento } = (ajuste as any).dia_trabalho.alocacao;
      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      const tipoFormatado = ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? 'gasto extra' : 'desconto';
      const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(ajuste.valor));
      
      // Lógica para o texto condicional do comprovante
      const textoComprovante = ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? '📄 *Comprovante segue abaixo.*' : '';

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome,
        tipoAjuste: tipoFormatado,
        valor: valorFormatado,
        motivo: ajuste.descricao || '',
        textoComprovante
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
        `*Aviso* 📝\n
        A promotora {{promotoraNome}} registrou {{tipoAjuste}} no valor de {{valor}} na ação *{{clienteNome}}* – {{tipoEventoNome}}.\n
        Motivo do {{tipoAjuste}}: {{motivo}}

{{textoComprovante}}`;

      // 3. Processar Template
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.AJUSTE_DIARIA,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && ajuste.comprovante_url) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: ajuste.comprovante_url
          });
        }
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.AJUSTE_DIARIA);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        if (ajuste.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && ajuste.comprovante_url) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: ajuste.comprovante_url
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar ajuste ${ajusteId}: ${error.message}`);
    }
  }

  async notificarFotosEnviadas(eventoId: number, promotoraId: number, fotoUrls: string[]) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (!nomeInstancia) return;

      const evento = await Evento.findByPk(eventoId, {
        include: [
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
        ]
      });

      const promotora = await Promotora.findByPk(promotoraId, { attributes: ['nome'] });

      if (!evento || !promotora) return;

      const promotoraNome = this.sanitizar(promotora.nome);
      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        promotoraNome,
        clienteNome,
        tipoEventoNome
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
        `Foto enviada pela *{{promotoraNome}}*\nEvento: *{{clienteNome}}* – {{tipoEventoNome}}.`;

      // 3. Processar Template (Variante: 'padrao')
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (destinatariosUsers.length > 0) {
        // Envia cada foto com a legenda do template
        for (const url of fotoUrls) {
          await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
            mediatype: "image", mimetype: "image/jpeg", media: url, caption: msgFinal
          });
        }
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.EVENTO_FOTOS_ENVIADAS);
      if (destinatariosGrupos.length > 0) {
        // Envia cada foto com a legenda do template
        for (const url of fotoUrls) {
          await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
            mediatype: "image", mimetype: "image/jpeg", media: url, caption: msgFinal
          });
        }
      }

    } catch (error: any) {
      console.error(`[Notification] Erro ao notificar fotos do evento ${eventoId}: ${error.message}`);
    }
  }

  async notificarRelatorioFinalizacao(eventoId: number, options?: { transaction?: Transaction }) {
    try {
      const nomeInstancia = await this.resolverInstancia(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      if (!nomeInstancia) return;

      const evento = await Evento.findByPk(eventoId, {
        include: [
          { model: Cliente, as: 'cliente', attributes: ['nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] },
          { model: EventoPromotora, as: 'detalhesPromotoras', include: [{ model: Promotora, as: 'promotora' }, { model: DiaTrabalhoPromotora, as: 'diarias', include: [{ model: AjusteDiaria, as: 'ajustes' }] }] },
          { model: EventoFornecedor, as: 'detalhesFornecedores', include: [{ model: Fornecedor, as: 'fornecedor' }] }
        ],
        transaction: options?.transaction
      });

      if (!evento) return;

      const clienteNome = this.sanitizar(evento.cliente?.nome_fantasia);
      const tipoEventoNome = this.sanitizar(evento.tipo_evento?.nome);

      let textoPromotoras = "";
      let totalPagoPromotoras = 0;
      if (evento.detalhesPromotoras && evento.detalhesPromotoras.length > 0) {
        textoPromotoras = evento.detalhesPromotoras.map(alocacao => {
          let totalDestaPromotora = 0;
          const datasTrabalhadas: string[] = [];
          if (alocacao.diarias) {
            alocacao.diarias.forEach(dia => {
              totalDestaPromotora += Number(dia.cache_dia || 0);
              if (dia.ajustes) {
                dia.ajustes.forEach((aj: { tipo: string; valor: any; }) => {
                  if (aj.tipo === 'gasto_extra') totalDestaPromotora += Number(aj.valor);
                  else if (aj.tipo === 'desconto') totalDestaPromotora -= Number(aj.valor);
                });
              }
              const diaStr = new Date(dia.data_trabalho).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
              datasTrabalhadas.push(diaStr);
            });
          }
          totalPagoPromotoras += totalDestaPromotora;
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalDestaPromotora);
          const nomeSanitizado = this.sanitizar(alocacao.promotora?.nome || 'Promotora');
          return `- ${nomeSanitizado}: ${valorFormatado} (${datasTrabalhadas.join(', ')})`;
        }).join('\n');
      } else { textoPromotoras = "- Nenhuma promotora alocada."; }

      let textoFornecedores = "";
      let totalPagoFornecedores = 0;
      if (evento.detalhesFornecedores && evento.detalhesFornecedores.length > 0) {
        textoFornecedores = evento.detalhesFornecedores.map((assoc: EventoFornecedor) => {
          const valor = Number(assoc.valor || 0);
          totalPagoFornecedores += valor;
          const valorFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
          const f = assoc.fornecedor as FornecedorInterface;
          const nomeForn = this.sanitizar(f?.nome);
          return `- ${nomeForn}: ${valorFormatado}`;
        }).join('\n');
      } else { textoFornecedores = "- Nenhum fornecedor vinculado."; }

      const valorRecebido = Number(evento.valor || 0);
      const custosTotais = totalPagoPromotoras + totalPagoFornecedores;
      const lucroBruto = valorRecebido - custosTotais;
      const impostos = lucroBruto > 0 ? lucroBruto * 0.15 : 0;
      const lucroLiquido = lucroBruto - impostos;
      const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

      // 1. Preparar Variáveis para o Template
      const variaveis = {
        clienteNome,
        tipoEventoNome,
        valorRecebido: fmt(valorRecebido),
        lucroBruto: fmt(lucroBruto),
        impostos: fmt(impostos),
        lucroLiquido: fmt(lucroLiquido)
      };

      // 2. Mensagem Padrão (Fallback)
      const mensagemPadrao =
`A ação *{{clienteNome}}* – {{tipoEventoNome}}* foi finalizada!
💵 *VALOR RECEBIDO:* {{valorRecebido}}
💰 *LUCRO BRUTO:* {{lucroBruto}}
🏛️ *IMPOSTOS/NF (15%):* -{{impostos}}
✅ *LUCRO LÍQUIDO:* {{lucroLiquido}}`;

      // 3. Processar Template (Variante: 'padrao')
      const msgFinal = await this.processarMensagem(
        TipoNotificacaoEnum.RELATORIO_FECHAMENTO,
        'padrao',
        variaveis,
        mensagemPadrao
      );

      const fileName = `Relatório Evento - ${clienteNome}.pdf`;
      console.log(`[Notification] Gerando PDF Relatório...`);
      const pdfBuffer = await pdfService.gerarPdfRelatorio(evento.toJSON());
      const pdfBase64 = pdfBuffer.toString('base64');

      // 1. USUÁRIOS
      const destinatariosUsers = await this.buscarDestinatarios(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      if (destinatariosUsers.length > 0) {
        await this.whatsapp.sendText(nomeInstancia, destinatariosUsers, msgFinal);
        await this.whatsapp.sendMedia(nomeInstancia, destinatariosUsers, {
          mediatype: "document", mimetype: "application/pdf", media: pdfBase64, fileName: fileName
        });
      }

      // 2. GRUPOS
      const destinatariosGrupos = await this.buscarGruposDestinatarios(TipoNotificacaoEnum.RELATORIO_FECHAMENTO);
      if (destinatariosGrupos.length > 0) {
        await this.whatsapp.sendTextGroup(nomeInstancia, destinatariosGrupos, msgFinal);
        await this.whatsapp.sendMediaGroup(nomeInstancia, destinatariosGrupos, {
          mediatype: "document", mimetype: "application/pdf", media: pdfBase64, fileName: fileName
        });
      }

    } catch (error: any) {
      console.error(`[Notification] Erro relatório fechamento: ${error.message}`);
    }
  }
}