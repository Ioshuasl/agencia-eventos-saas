import axios from 'axios';

import { sendText as evolutionSendText } from '../../../shared/integrations/evolution/evolution_client.js';
import type { EvolutionConfig } from '../../../shared/integrations/evolution/evolution_interface.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { configuracoesPublic } from '../../configuracoes/configuracoes_public.js';
import { INTEGRACAO_PROVEDOR } from '../../configuracoes/enum/integracao_provedor_enum.js';
import type {
  SendWhatsappTextInput,
  SendWhatsappTextResult,
} from '../interfaces/whatsapp_interface.js';

const EVOLUTION_REQUIRED_KEYS = ['api_url', 'api_key', 'instance_name'] as const;

function normalizePhone(telefone: string): string {
  return telefone.replace(/\D/g, '');
}

async function resolveEvolutionConfig(): Promise<EvolutionConfig> {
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

  return {
    api_url: chaves.api_url.trim(),
    api_key: chaves.api_key.trim(),
    instance_name: chaves.instance_name.trim(),
  };
}

export class WhatsappService {
  async sendText(input: SendWhatsappTextInput): Promise<SendWhatsappTextResult> {
    const config = await resolveEvolutionConfig();
    const telefone = normalizePhone(input.telefone);

    if (telefone.length < 10) {
      throw new AppError(400, 'Telefone inválido');
    }

    try {
      const providerResponse = await evolutionSendText(config, {
        number: telefone,
        text: input.mensagem,
      });

      return {
        telefone,
        enviado: true,
        provider_response: providerResponse,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const providerMessage =
          (error.response?.data as { message?: string } | undefined)?.message ??
          error.message ??
          'Falha ao enviar mensagem via Evolution';

        throw new AppError(
          status && status >= 400 && status < 600 ? status : 502,
          `Evolution API: ${providerMessage}`,
        );
      }

      throw error;
    }
  }
}

export const whatsappService = new WhatsappService();
