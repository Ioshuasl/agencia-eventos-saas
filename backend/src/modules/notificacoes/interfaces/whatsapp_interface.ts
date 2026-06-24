export interface SendWhatsappTextInput {
  telefone: string;
  mensagem: string;
}

export interface SendWhatsappTextResult {
  telefone: string;
  enviado: boolean;
  provider_response?: unknown;
}
