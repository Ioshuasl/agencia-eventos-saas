import type {
  SendWhatsappTextInput,
  SendWhatsappTextResult,
} from './interfaces/whatsapp_interface.js';
import { whatsappService, WhatsappService } from './services/whatsapp_service.js';

export { whatsappService, WhatsappService };
export type { SendWhatsappTextInput, SendWhatsappTextResult };

/** API pública do módulo notificacoes para NTF-02+ e demais cross-module. */
export const notificacoesPublic = {
  sendTextMessage: (input: SendWhatsappTextInput): Promise<SendWhatsappTextResult> =>
    whatsappService.sendText(input),
};
