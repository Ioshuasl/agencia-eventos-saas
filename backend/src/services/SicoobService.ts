import axios, { AxiosInstance } from 'axios';
import https from 'https';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { URLSearchParams } from 'url';

// ==============================================================================
// 1. CONFIGURAÇÃO
// ==============================================================================
dotenv.config();

const config = {
    clientId: process.env.SICOOB_CLIENT_ID || '',
    authUrl: 'https://auth.sicoob.com.br/auth/realms/cooperado/protocol/openid-connect/token',
    apiUrl: 'https://api.sicoob.com.br/conta-corrente/v4',
    certPath: process.env.CERT_PFX_PATH 
        ? path.resolve(process.cwd(), process.env.CERT_PFX_PATH.replace(/"/g, '')) 
        : '',
    certPass: process.env.CERT_PASSWORD || ''
};

// ==============================================================================
// 2. INTERFACES & UTILS
// ==============================================================================

export interface SicoobTokenResponse {
    access_token: string;
    expires_in: number;
    scope: string;
}

export interface SicoobExtratoParams {
    numeroContaCorrente: string;
    dataInicio: Date;
    dataFim: Date;
}

// Função auxiliar para decodificar JWT sem bibliotecas externas
function decodeJwt(token: string) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return { error: 'Falha ao decodificar token' };
    }
}

// ==============================================================================
// 3. AGENTE HTTPS (mTLS)
// ==============================================================================
let pfx: Buffer | undefined;
try {
    if (fs.existsSync(config.certPath)) {
        pfx = fs.readFileSync(config.certPath);
        console.log(`🔐 Certificado carregado: ${config.certPath} (${pfx.length} bytes)`);
    } else {
        console.error(`❌ Certificado NÃO encontrado em: ${config.certPath}`);
    }
} catch (err) {
    console.error('Erro ao ler certificado PFX', err);
}

const httpsAgent = new https.Agent({
    pfx: pfx,
    passphrase: config.certPass,
    rejectUnauthorized: true,
    minVersion: 'TLSv1.2'
});

const api: AxiosInstance = axios.create({
    httpsAgent: httpsAgent,
    headers: { 'Content-Type': 'application/json' }
});

// Interceptor para logar a requisição exata saindo
api.interceptors.request.use(request => {
    console.log(`\n🚀 [Axios] ${request.method?.toUpperCase()} ${request.baseURL || ''}${request.url}`);
    console.log(`   Headers:`, JSON.stringify(request.headers, null, 2));
    console.log(`   Params:`, JSON.stringify(request.params, null, 2));
    if (request.data) console.log(`   Body:`, request.data);
    return request;
});

// ==============================================================================
// 4. SERVIÇO SICOOB
// ==============================================================================

export class SicoobService {
    private token: string | null = null;

    private async getAuthToken(): Promise<string> {
        console.log('\n=== 1. AUTENTICAÇÃO (TOKEN) ===');
        
        try {
            const params = new URLSearchParams();
            params.append('grant_type', 'client_credentials');
            params.append('client_id', config.clientId);
            params.append('scope', 'cco_extrato cco_saldo openid'); 

            const response = await api.post<SicoobTokenResponse>(config.authUrl, params, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });

            this.token = response.data.access_token;
            
            // --- ANÁLISE DO TOKEN ---
            console.log('✅ Token gerado com sucesso.');
            const decoded = decodeJwt(this.token);
            console.log('🕵️  [TOKEN INSPECTOR] O que o Sicoob diz que você é:');
            console.log(`   • Client ID (azp): ${decoded.azp}`);
            console.log(`   • Subject (CNPJ/CPF da conta): ${decoded.sub}`);
            console.log(`   • Escopos Concedidos: ${decoded.scope}`);
            console.log(`   • CNPJ no Certificado (cnf):`, JSON.stringify(decoded.cnf));
            // -------------------------

            console.log("resposta da função getAuthToken:",response.data)

            return this.token;

        } catch (error: any) {
            console.error('❌ Falha Auth:', error.response?.data || error.message);
            throw error;
        }
    }

    public async buscarExtrato(params: SicoobExtratoParams) {
        if (!this.token) await this.getAuthToken();

        console.log(`\n=== 2. BUSCA DE EXTRATO (Conta: ${params.numeroContaCorrente}) ===`);

        const mes = params.dataInicio.getMonth() + 1; 
        const ano = params.dataInicio.getFullYear();
        const diaInicial = String(params.dataInicio.getDate()).padStart(2, '0');
        const diaFinal = String(params.dataFim.getDate()).padStart(2, '0');

        const url = `${config.apiUrl}/extrato/${mes}/${ano}`;

        try {
            const response = await api.get(url, {
                headers: {
                    Authorization: `Bearer ${this.token}`,
                    client_id: config.clientId,
                    Accept: 'application/json',
                },
                params: {
                    numeroContaCorrente: params.numeroContaCorrente,
                    diaInicial: diaInicial,
                    diaFinal: diaFinal,
                    agruparCNAB: true
                }
            });

            console.log('✅ SUCESSO! Dados recebidos.');
            return response.data;

        } catch (error: any) {
            console.log(`❌ ERRO na conta ${params.numeroContaCorrente}`);
            if (error.response) {
                console.error(`   Status: ${error.response.status}`);
                console.error(`   Headers de Resposta:`, JSON.stringify(error.response.headers['x-global-transaction-id'] ? { 'x-global-transaction-id': error.response.headers['x-global-transaction-id'] } : {}, null, 2));
                console.error(`   Body:`, JSON.stringify(error.response.data, null, 2));
            } else {
                console.error(`   Erro de rede/config: ${error.message}`);
            }
            // Não joga erro aqui para permitir testar outros formatos
            return null;
        }
    }
}

// ==============================================================================
// 5. EXECUÇÃO DO TESTE (FINAL)
// ==============================================================================

async function main() {
    const service = new SicoobService();
    
    const hoje = new Date();
    const inicioMes = new Date();
    inicioMes.setDate(1); 

    // Voltamos para o número que aparece DENTRO do seu token descodificado
    const contaDoPdf = '211028'; 

    console.log(`\n🚀 Iniciando teste FINAL REAL com conta do Token: "${contaDoPdf}"`);
    
    // Pequeno delay para limpar rate limit
    await new Promise(resolve => setTimeout(resolve, 2000));

    const resultado = await service.buscarExtrato({
        numeroContaCorrente: contaDoPdf,
        dataInicio: inicioMes,
        dataFim: hoje
    });

    if (resultado) {
        console.log('✅ SUCESSO! Extrato Recebido:');
        console.log(JSON.stringify(resultado, null, 2));
    } else {
        console.log('❌ Falhou.');
    }
}

main();