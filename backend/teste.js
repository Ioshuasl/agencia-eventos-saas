const axios = require('axios');
const qs = require('qs');
const https = require('https'); // Necessário para o Agente SSL
const fs = require('fs');       // Necessário para ler o arquivo
const path = require('path');

// Configuração do Certificado (O mesmo do seu .env)
// Ajuste o caminho se necessário para apontar para o seu arquivo .pfx
const certPath = path.resolve(__dirname, './certificados/PRISCILA CANDIDA OPPUS- SENHA- 12345678.pfx');
const certPass = '12345678'; 

// Cria o Agente que "segura" o certificado
const httpsAgent = new https.Agent({
  pfx: fs.readFileSync(certPath),
  passphrase: certPass,
  minVersion: 'TLSv1.2', // Importante para Produção
  rejectUnauthorized: false // Pode ser true em produção se a cadeia estiver ok
});

let data = qs.stringify({
  'client_id': 'eefe5464-309a-445c-b115-7a044d7b779c',
  'client_secret': '0b973626-2f99-4dd5-bd3d-c5e2f3934734',
  'grant_type': 'client_credentials' 
});

let config = {
  method: 'post',
  maxBodyLength: Infinity,
  url: 'https://openapi.bradesco.com.br/auth/server-mtls/v2/token',
  headers: { 
    'Content-Type': 'application/x-www-form-urlencoded', 
    // Removemos o Cookie fixo pois ele expira e não é necessário para gerar token
  },
  data : data,
  httpsAgent: httpsAgent // <--- AQUI ESTÁ A MÁGICA
};

axios.request(config)
.then((response) => {
  console.log('Sucesso:', JSON.stringify(response.data));
})
.catch((error) => {
  console.log('Erro:', error.response ? error.response.data : error.message);
});