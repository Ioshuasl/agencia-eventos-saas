const fs = require('fs');
const path = require('path');
const forge = require('node-forge');

// --- CONFIGURAÇÃO ---
const pfxFilename = "PRISCILA CANDIDA OPPUS- SENHA- 12345678.pfx";
const pfxPassword = "12345678";
const outputFilename = "certificado_publico_bradesco.pem";

// Caminhos
const pfxPath = path.resolve(__dirname, 'certificados', pfxFilename);
const outPath = path.resolve(__dirname, 'certificados', outputFilename);

console.log(`📖 Lendo arquivo: ${pfxFilename}...`);

try {
    // 1. Ler o arquivo como binário
    const pfxBuffer = fs.readFileSync(pfxPath);
    
    // 2. Converter buffer do Node para string binária do Forge
    const pfxAsn1 = forge.asn1.fromDer(pfxBuffer.toString('binary'));
    
    // 3. Descriptografar o PFX (pode lançar erro se a senha estiver errada)
    const p12 = forge.pkcs12.pkcs12FromAsn1(pfxAsn1, pfxPassword);
    
    // 4. Procurar pelos "Bags" de Certificado (CertBag)
    const bags = p12.getBags({ bagType: forge.pki.oids.certBag });
    const certBag = bags[forge.pki.oids.certBag];

    if (certBag && certBag.length > 0) {
        // Pega o primeiro certificado encontrado (geralmente é o do cliente)
        const cert = certBag[0].cert;
        
        // 5. Converter para formato PEM
        const pem = forge.pki.certificateToPem(cert);
        
        // 6. Salvar
        fs.writeFileSync(outPath, pem);
        
        console.log(`\n✅ SUCESSO! Chave pública extraída.`);
        console.log(`📂 Arquivo gerado: ${outPath}`);
        console.log(`\n👉 AGORA: Vá no Portal Bradesco > App iaxion > Certificados.`);
        console.log(`   Faça o upload do arquivo "certificado_publico_bradesco.pem".`);
        
    } else {
        console.error('❌ Erro: Nenhum certificado público encontrado dentro deste PFX.');
    }

} catch (error) {
    console.error('\n❌ ERRO FATAL:');
    if (error.message.includes('password')) {
        console.error('A senha do certificado parece estar incorreta.');
    } else {
        console.error(error.message);
    }
}