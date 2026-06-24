import axios from 'axios';

import type { EvolutionConfig, SendTextInput, SendTextResult } from './evolution_interface.js';

function buildSendTextUrl(config: EvolutionConfig): string {
  const baseUrl = config.api_url.replace(/\/+$/, '');
  const instance = encodeURIComponent(config.instance_name);
  return `${baseUrl}/message/sendText/${instance}`;
}

export async function sendText(
  config: EvolutionConfig,
  input: SendTextInput,
): Promise<SendTextResult> {
  const url = buildSendTextUrl(config);

  const response = await axios.post<SendTextResult>(
    url,
    {
      number: input.number,
      text: input.text,
    },
    {
      headers: {
        apikey: config.api_key,
        'Content-Type': 'application/json',
      },
      timeout: 30_000,
      validateStatus: (status) => status >= 200 && status < 300,
    },
  );

  return response.data;
}
