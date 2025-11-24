const fs = require('fs');
const forge = require('node-forge');
const path = require('path');

// --- CONFIGURAÇÃO ---
const pfxFilename = "PRISCILA CANDIDA OPPUS- SENHA- 12345678.pfx";
const pfxPassword = "12345678";

try {
    const pfxPath = path.resolve(__dirname, 'certificados', pfxFilename);
    console.log(`🔍 Lendo PFX: ${pfxFilename}\n`);

    const pfxBuffer = fs.readFileSync(pfxPath);
    const pfxAsn1 = forge.asn1.fromDer(pfxBuffer.toString('binary'));
    const p12 = forge.pkcs12.pkcs12FromAsn1(pfxAsn1, pfxPassword);

    // Pega o certificado do cliente
    const bags = p12.getBags({ bagType: forge.pki.oids.certBag });
    const certBag = bags[forge.pki.oids.certBag][0];
    const cert = certBag.cert;

    // --- 1. DADOS DO DONO (SUBJECT) ---
    console.log('👤 --- DADOS DO TITULAR (Você) ---');
    
    const subjectAttrs = cert.subject.attributes;
    
    // Tenta achar o CN (Common Name) onde geralmente fica Razão Social : CNPJ
    const cn = subjectAttrs.find(attr => attr.name === 'commonName');
    console.log(`   • CN Completo (Razão + CNPJ): ${cn ? cn.value : 'Não encontrado'}`);

    // Tenta extrair CNPJ via Regex (Padrão ICP-Brasil comum: Nome:CNPJ)
    if (cn && cn.value) {
        const cnpjMatch = cn.value.match(/:(\d{14})/);
        if (cnpjMatch) {
            console.log(`   • CNPJ Identificado: ${cnpjMatch[1]}`);
        }
    }

    // Outros campos
    const o = subjectAttrs.find(attr => attr.name === 'organizationName');
    console.log(`   • Organização (O): ${o ? o.value : 'N/A'}`);
    
    const ou = subjectAttrs.filter(attr => attr.name === 'organizationalUnitName');
    console.log(`   • Unidades Organizacionais (OU): ${ou.map(k => k.value).join(', ')}`);


    // --- 2. DADOS DA AUTORIDADE (ISSUER) ---
    console.log('\nYz --- DADOS DA EMISSORA (CA) ---');
    
    const issuerAttrs = cert.issuer.attributes;
    const issuerCn = issuerAttrs.find(attr => attr.name === 'commonName');
    const issuerO = issuerAttrs.find(attr => attr.name === 'organizationName');

    console.log(`   • Autoridade Certificadora (CN): ${issuerCn ? issuerCn.value : 'N/A'}`);
    console.log(`   • Organização Emissora (O): ${issuerO ? issuerO.value : 'N/A'}`);


    // --- 3. VALIDADE ---
    console.log('\nOc --- VALIDADE ---');
    console.log(`   • Válido a partir de: ${cert.validity.notBefore}`);
    console.log(`   • Válido até: ${cert.validity.notAfter}`);

    const hoje = new Date();
    const expirado = hoje > cert.validity.notAfter;
    console.log(`   • Status: ${expirado ? '❌ EXPIRADO' : '✅ VÁLIDO'}`);

} catch (error) {
    console.error('❌ Erro ao ler o certificado:', error.message);
}