import path from 'path';
import fs from 'fs';
import { Op } from 'sequelize';
import { EvolutionService } from '../EvolutionService'; // Ajuste o caminho
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum'; // Ajuste o caminho
import { Usuario } from '../../models';
import GrupoWhatsapp from '../../models/Whatsapp/GrupoWhatsappModels'; // Ajuste o caminho
import InstanciaWhatsapp from '../../models/Whatsapp/InstanciaWhatsappModels'; // Ajuste o caminho
import MensagemTemplate from '../../models/Whatsapp/MensagemTemplateModels'; // Ajuste o caminho

export abstract class NotificationBase {
  protected whatsapp: EvolutionService;
  protected baseUrlFrontend: string;
  protected tempDir: string;

  constructor() {
    this.whatsapp = new EvolutionService();
    this.baseUrlFrontend = 'https://projeto-oppus-app.lwcbm0.easypanel.host/promotora/login';
    this.tempDir = path.resolve(process.cwd(), 'temp');

    try {
      if (!fs.existsSync(this.tempDir)) {
        fs.mkdirSync(this.tempDir, { recursive: true });
      }
    } catch (error) {
      console.error(`[NotificationBase] Erro ao criar temp:`, error);
    }
  }

  protected sanitizar(texto: string | undefined | null): string {
    if (!texto) return '';
    return texto.trim().replace(/\s+/g, ' ');
  }

  protected corrigirFormatacaoWhatsapp(mensagem: string): string {
    if (!mensagem) return '';
    return mensagem.replace(/\*\s+([^*]+?)\s+\*/g, '*$1*');
  }

  protected async processarMensagem(
    tipo: TipoNotificacaoEnum,
    variante: string,
    variaveis: Record<string, string | number>,
    mensagemPadrao: string
  ): Promise<string> {
    try {
      const template = await MensagemTemplate.findOne({ 
        where: { tipo, variante, ativo: true } 
      });

      if (template && template.conteudo) {
        let textoFinal = template.conteudo;
        Object.keys(variaveis).forEach(chave => {
          const valor = variaveis[chave] !== undefined && variaveis[chave] !== null ? String(variaveis[chave]) : '';
          const regex = new RegExp(`{{${chave}}}`, 'g');
          textoFinal = textoFinal.replace(regex, valor);
        });
        return this.corrigirFormatacaoWhatsapp(textoFinal);
      }
    } catch (error) {
      console.warn(`[Notification] Template fallback para ${tipo}/${variante}`);
    }
    return this.corrigirFormatacaoWhatsapp(mensagemPadrao);
  }

  protected async resolverInstancia(tipo: TipoNotificacaoEnum): Promise<string | null> {
    const instancia = await InstanciaWhatsapp.findOne({
      where: { ativa: true, funcoes_vinculadas: { [Op.contains]: [tipo] } }
    });
    return instancia ? instancia.nome_api : null;
  }

  protected async buscarDestinatarios(tipo: TipoNotificacaoEnum): Promise<string[]> {
    const usuarios = await Usuario.findAll({
      where: { [`configuracao_notificacoes.${tipo}`]: true, numero_telefone: { [Op.ne]: null } },
      attributes: ['numero_telefone']
    });
    return usuarios.map(u => u.numero_telefone).filter((t): t is string => !!t);
  }

  protected async buscarGruposDestinatarios(tipo: TipoNotificacaoEnum): Promise<string[]> {
    const grupos = await GrupoWhatsapp.findAll({
      where: { ativo: true, tipos_notificacao: { [Op.contains]: [tipo] } },
      attributes: ['jid']
    });
    return grupos.map(g => g.jid);
  }
}