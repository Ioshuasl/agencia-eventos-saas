// src/types/Whatsapp/GrupoWhatsappInterface.ts

export interface GrupoWhatsappInterface {
  id: number;
  nome: string;
  jid: string;
  instancia_id?: number | null;
  tipos_notificacao: string[]; // Array de strings (ex: 'orcamento_aprovado')
  ativo: boolean;
  created_at?: string;
  updated_at?: string;
}