import axios, { AxiosInstance } from 'axios';
import https from 'https';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { URLSearchParams } from 'url';

// ==============================================================================
// 1. CONFIGURAÇÃO (Carregamento de variáveis e Certificado)
// ==============================================================================
dotenv.config();

const isProd = process.env.NODE_ENV === 'producao';

const config = {
    isProd,
    baseUrl: isProd ? process.env.API_URL_PROD : process.env.API_URL_SANDBOX,
    // Em Produção o path costuma ser v1, em Sandbox v2 (conforme manuais/postman)
    authPath: '/auth/server-mtls/v2/token',
    clientId: process.env.BRADESCO_CLIENT_ID || '',
    clientSecret: process.env.BRADESCO_CLIENT_SECRET || '',
    // Resolve o caminho absoluto a partir da raiz do projeto (process.cwd())
    certPath: process.env.CERT_PFX_PATH 
        ? path.resolve(process.cwd(), process.env.CERT_PFX_PATH.replace(/"/g, '')) // Remove aspas extras se houver
        : '',
    certPass: process.env.CERT_PASSWORD || ''
};

// Validação de Segurança: Não inicia se não achar o certificado
if (!fs.existsSync(config.certPath)) {
    console.error(`❌ [BradescoService] Certificado não encontrado no caminho: ${config.certPath}`);
    // Dependendo da sua estratégia, pode lançar erro ou não
    // throw new Error('Certificado mTLS não encontrado');
} else {
    console.log(`✅ [BradescoService] Certificado carregado: ${config.certPath}`);
}

// ==============================================================================
// 2. TYPES E INTERFACES (Definições baseadas na documentação JSON)
// ==============================================================================

export interface BradescoTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number; // Tempo em segundos
}

export interface ExtratoParams {
    agencia: string;
    conta: string;
    tipo: 'cc' | 'cp'; // Conta Corrente ou Poupança
    dataInicio: Date;
    dataFim: Date;
}

// Interface genérica para resposta de erro do Bradesco
interface BradescoError {
    codigo?: string | number;
    mensagem?: string;
    message?: string;
}

// ==============================================================================
// 3. API AXIOS COM AGENTE HTTPS (mTLS)
// ==============================================================================

// Lê o arquivo do certificado
let pfx: Buffer | undefined;
try {
    if (fs.existsSync(config.certPath)) {
        pfx = fs.readFileSync(config.certPath);
    }
} catch (err) {
    console.error('Erro ao ler arquivo .pfx', err);
}

// Configura o Agente HTTPS injetando o certificado e a senha
const httpsAgent = new https.Agent({
    pfx: pfx,
    passphrase: config.certPass,
    rejectUnauthorized: false,
    minVersion: 'TLSv1.2'
});

// Instância base do Axios
const api: AxiosInstance = axios.create({
    baseURL: config.baseUrl,
    httpsAgent: httpsAgent,
    headers: {
        'Content-Type': 'application/json'
    }
});

// ==============================================================================
// 4. CLASSE DE SERVIÇO (Lógica de Negócio)
// ==============================================================================

export class BradescoService {
    private token: string | null = null;
    private tokenExpiration: number = 0;

    /**
     * Formata data para o padrão estrito do Bradesco: DDMMYYYY
     * Exemplo: 2025-11-23 -> "23112025"
     */
    private formatDate(date: Date): string {
        const d = new Date(date);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0'); // Mês começa em 0
        const year = d.getFullYear();
        return `${day}${month}${year}`;
    }

    /**
     * Realiza a autenticação OAuth2 mTLS.
     * Gerencia cache do token para evitar chamadas excessivas.
     */
    private async getAuthToken(): Promise<string> {
        const now = Date.now();
        
        // Verifica se tem token e se ele ainda é válido (com margem de 60s)
        if (this.token && now < this.tokenExpiration - 60000) {
            return this.token;
        }

        console.log('🔄 [BradescoService] Gerando novo access_token...');

        const agent = api.defaults.httpsAgent as https.Agent;
        
        if (!agent) {
            throw new Error('❌ [BradescoService] FATAL: O Axios não tem um httpsAgent configurado. O certificado NÃO será enviado.');
        }

        console.log(agent)

        console.log("Base URL", config.baseUrl)
        console.log("Auth Path", config.authPath)

        try {
            // O endpoint de token exige dados urlencoded
            const params = new URLSearchParams();
            params.append('grant_type', 'client_credentials');
            params.append('client_id', config.clientId);
            params.append('client_secret', config.clientSecret);

            const response = await api.post<BradescoTokenResponse>(config.authPath, params, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });

            this.token = response.data.access_token;
            // expires_in vem em segundos, convertemos para milissegundos
            this.tokenExpiration = now + (response.data.expires_in * 1000);
            
            console.log('🔑 [BradescoService] Token gerado com sucesso.');
            return this.token;
        } catch (error: any) {
            const errorData = error
            console.error('❌ [BradescoService] Erro na autenticação:', errorData);
            throw new Error('Falha ao autenticar no Bradesco Developers');
        }
    }

    /**
     * Busca o extrato de conciliação bancária.
     */
    public async buscarExtrato(params: ExtratoParams) {
        // Garante um token válido
        const token = await this.getAuthToken();
        
        // Endpoint extraído do JSON de Consulta de Extrato
        const path = '/v1/fornecimento-extratos-contas/extratos';

        try {
            const response = await api.get(path, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Accept': 'application/json', 
                    'User-Agent': 'PostmanRuntime/7.26.8'
                },
                params: {
                    agencia: params.agencia,
                    conta: params.conta,
                    tipo: params.tipo,
                    dataInicio: this.formatDate(params.dataInicio),
                    dataFim: this.formatDate(params.dataFim)
                }
            });

            return response.data;

        } catch (error: any) {
            // Tratamento de erros específicos mapeados na documentação
            if (error.response) {
                const status = error.response.status;
                const data: BradescoError = error.response.data;
                
                if (status === 400) {
                    console.error('❌ [BradescoService] 400 Bad Request: Dados inválidos (Data, Agência, Conta).', data);
                } else if (status === 401) {
                    console.error('❌ [BradescoService] 401 Unauthorized: Token inválido ou Certificado rejeitado.', data);
                    // Força renovação do token na próxima chamada se for erro de token
                    this.token = null; 
                } else if (status === 403) {
                    console.error('❌ [BradescoService] 403 Forbidden: Sem permissão no escopo ou produto não contratado.', data);
                } else if (status === 422) {
                    console.error('❌ [BradescoService] 422 Unprocessable Entity: Erro de negócio (ex: Conta não encontrada).', data);
                } else {
                    console.error(`❌ [BradescoService] Erro ${status}:`, data);
                }
                
                throw new Error(`Erro API Bradesco: ${JSON.stringify(data)}`);
            }
            throw error;
        }
    }
}

// ==============================================================================
// 5. EXEMPLO DE USO (Para testar, descomente e chame este arquivo)
// ==============================================================================


async function main() {
    const service = new BradescoService();
    try {
        console.log('🚀 Iniciando teste de integração...');

        // Datas de exemplo
        const hoje = new Date();
        const seteDiasAtras = new Date();
        seteDiasAtras.setDate(hoje.getDate() - 7);

        const resultado = await service.buscarExtrato({
            agencia: '0265', // Agência Sandbox (conforme JSON)
            conta: '00496219',  // Conta Sandbox (conforme JSON)
            tipo: 'cc',
            dataInicio: seteDiasAtras,
            dataFim: hoje
        });

        console.log('✅ Resultado do Extrato:', JSON.stringify(resultado, null, 2));

    } catch (error) {
        console.error('💀 Erro fatal no teste:', error);
    }
}

main(); 
