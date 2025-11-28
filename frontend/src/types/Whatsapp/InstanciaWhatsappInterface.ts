export interface InstanciaWhatsappInterface {
  id: number;
  nome_api: string;        // Slug (ex: oppus_financeiro)
  numero_telefone: string | null;
  funcoes_vinculadas: string[]; // Array de strings (Enums)
  ativa: boolean;
  
  // Opcionais (se o backend retornar timestamps)
  created_at?: string;
  updated_at?: string;
}