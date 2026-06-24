export interface EvolutionConfig {
  api_url: string;
  api_key: string;
  instance_name: string;
}

export interface SendTextInput {
  number: string;
  text: string;
}

export interface SendTextResult {
  key?: {
    remoteJid?: string;
    id?: string;
  };
  message?: unknown;
  [key: string]: unknown;
}
