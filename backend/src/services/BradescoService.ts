import axios, { AxiosInstance } from 'axios';
import https from 'https';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { URLSearchParams } from 'url';

// ==============================================================================
// 1. CONFIGURAÇÃO E LOGS DE INICIALIZAÇÃO
// ==============================================================================
dotenv.config();

console.log('\n🔍 [DEBUG] Iniciando configuração do BradescoService...');

const isProd = process.env.NODE_ENV === 'producao';

// Força a URL que você confirmou que funciona
const API_URL = 'https://openapisandbox.prebanco.com.br';
const AUTH_PATH = '/auth/server-mtls/v2/token';

const config = {
    baseUrl: API_URL,
    clientId: process.env.BRADESCO_CLIENT_ID || '',
    clientSecret: process.env.BRADESCO_CLIENT_SECRET || '',
    
    // Caminhos resolvidos a partir da raiz do projeto
    certPublicPath: path.resolve(process.cwd(), process.env.BRADESCO_CERT_PUBLIC_PATH || './backend/certificados/parceiro.homologacao.cert.pem'),
    certKeyPath: path.resolve(process.cwd(), process.env.BRADESCO_CERT_KEY_PATH || './backend/certificados/parceiro.homologacao.key.pem')
};

// LOGS DE CHECKLIST
console.log(`Checking Client ID: ${config.clientId ? 'OK (Presente)' : '❌ FALTANDO'}`);
console.log(`Checking Client Secret: ${config.clientSecret ? 'OK (Presente)' : '❌ FALTANDO'}`);
console.log(`Path Certificado Público: ${config.certPublicPath}`);
console.log(`Path Chave Privada: ${config.certKeyPath}`);

// ==============================================================================
// 2. CONFIGURAÇÃO DO AGENTE HTTPS (CRÍTICO PARA mTLS)
// ==============================================================================

const getHttpsAgent = () => {
    try {
        const certExists = fs.existsSync(config.certPublicPath);
        const keyExists = fs.existsSync(config.certKeyPath);

        console.log(`\n📂 [DEBUG] Status dos Arquivos:`);
        console.log(`   - Certificado Público existe? ${certExists ? '✅ SIM' : '❌ NÃO'}`);
        console.log(`   - Chave Privada existe? ${keyExists ? '✅ SIM' : '❌ NÃO'}`);

        if (!certExists || !keyExists) {
            throw new Error(`Arquivos de certificado não encontrados nos caminhos:\n${config.certPublicPath}\n${config.certKeyPath}`);
        }

        const cert = fs.readFileSync(config.certPublicPath);
        const key = fs.readFileSync(config.certKeyPath);

        console.log(`🔐 [DEBUG] Arquivos lidos com sucesso. Criando Agente HTTPS...`);

        return new https.Agent({
            cert: cert,
            key: key,
            rejectUnauthorized: false, // OBRIGATÓRIO PARA SANDBOX (Aceitar autoassinado)
            minVersion: 'TLSv1.2'
        });

    } catch (error: any) {
        console.error('❌ [DEBUG] Erro fatal ao criar HTTPS Agent:', error.message);
        process.exit(1); // Para o script se não tiver certificado
    }
};

const httpsAgent = getHttpsAgent();

const api: AxiosInstance = axios.create({
    baseURL: config.baseUrl,
    httpsAgent: httpsAgent,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Interceptor para logar erros de requisição com detalhes
api.interceptors.response.use(
    response => response,
    error => {
        console.error('\n❌ [AXIOS ERROR INTERCEPTOR]');
        if (error.code) console.error(`   Code: ${error.code}`);
        if (error.message) console.error(`   Message: ${error.message}`);
        if (error.response) {
            console.error(`   Status: ${error.response.status}`);
            console.error('   Data:', JSON.stringify(error.response.data, null, 2));
        }
        return Promise.reject(error);
    }
);

// ==============================================================================
// 3. TYPES
// ==============================================================================

export interface BradescoTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number; 
}

// ==============================================================================
// 4. CLASSE DE SERVIÇO
// ==============================================================================

export class BradescoService {

    /**
     * Função pública dedicada apenas para testar a autenticação
     */
    public async testeConexao() {
        console.log('\n🚀 [TESTE] Iniciando teste isolado de autenticação...');
        console.log(`📡 Endpoint Alvo: POST ${config.baseUrl}${AUTH_PATH}`);

        try {
            const params = new URLSearchParams();
            params.append('grant_type', 'client_credentials');
            params.append('client_id', config.clientId);
            params.append('client_secret', config.clientSecret);

            // Log do que será enviado (ocultando segredos)
            console.log('📦 [DEBUG] Payload enviado (x-www-form-urlencoded):');
            console.log(`   grant_type: client_credentials`);
            console.log(`   client_id: ${config.clientId.substring(0, 5)}...`);
            
            const response = await api.post<BradescoTokenResponse>(AUTH_PATH, params, {
                headers: { 
                    'Content-Type': 'application/x-www-form-urlencoded' 
                }
            });

            console.log('\n✅ [SUCESSO] Token gerado com êxito!');
            console.log('🔑 Access Token (início):', response.data.access_token);
            console.log('⏳ Expira em:', response.data.expires_in, 'segundos');

            return response.data;

        } catch (error: any) {
            console.error('\n💀 [FALHA NO TESTE]');
            // O interceptor já logou os detalhes, mas aqui pegamos exceções de rede (ex: DNS, SSL handshake)
            if (!error.response) {
                console.error('⚠️ Erro de Rede/SSL (Sem resposta do servidor).');
                console.error('   Causas prováveis: Certificado incorreto, firewall bloqueando, ou URL errada.');
            }
        }
    }
}

// ==============================================================================
// 5. EXECUÇÃO DO TESTE
// ==============================================================================

// Execute este arquivo diretamente com `npx ts-node src/services/BradescoService.ts`
if (require.main === module) {
    const service = new BradescoService();
    service.testeConexao();
}