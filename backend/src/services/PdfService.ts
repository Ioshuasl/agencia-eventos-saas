
import puppeteer, { Browser } from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';

// --- Helpers de Formatação ---
const formatCurrency = (value: number | null | undefined) => {
  const numericValue = Number(value || 0);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(numericValue);
};

const formatDate = (dateInput: Date | string | null | undefined) => {
  if (!dateInput) return null;
  try {
    const d = typeof dateInput === 'string' 
      ? new Date(dateInput.includes('T') ? dateInput : `${dateInput}T00:00:00Z`) 
      : dateInput;
    return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) { return null; }
};

const formatDocumento = (val: string | undefined | null) => {
  if (!val) return null;
  const v = val.replace(/\D/g, '');
  return v.length > 11 
    ? v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") 
    : v.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
};

const formatTelefone = (val: string | undefined | null) => {
  if (!val) return null;
  const v = val.replace(/\D/g, '');
  if (v.length === 11) return v.replace(/^(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (v.length === 10) return v.replace(/^(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return val;
};

const formatEnderecoCompleto = (endereco: any) => {
    if (!endereco) return null;
    const partes = [
        endereco.logradouro,
        endereco.bairro,
        endereco.cidade && endereco.estado ? `${endereco.cidade}-${endereco.estado}` : (endereco.cidade || endereco.estado)
    ].filter(parte => parte && parte.trim() !== '');
    return partes.length > 0 ? partes.join(', ') : null;
};

class PdfService {
  
  // Singleton para manter o navegador aberto
  private browser: Browser | null = null;
  private closeTimer: NodeJS.Timeout | null = null;
  private logoCache: string | null = null;
  private isInitializing: boolean = false;

  /**
   * Método de Aquecimento (Chamado pelo server.ts)
   */
  public async warmUp() {
    console.log("[PdfService] 🔥 Iniciando WarmUp...");
    try {
        const start = Date.now();
        await this.getBrowserInstance();
        console.log(`[PdfService] ✅ WarmUp concluído em ${Date.now() - start}ms! Navegador pronto.`);
    } catch (error) {
        console.error("[PdfService] ❌ Falha no WarmUp:", error);
    }
  }

  private async getBrowserInstance(): Promise<Browser> {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }

    if (this.browser && this.browser.isConnected()) {
      return this.browser;
    }

    if (this.isInitializing) {
        while (this.isInitializing) {
            await new Promise(r => setTimeout(r, 100));
        }
        if (this.browser && this.browser.isConnected()) return this.browser;
    }

    this.isInitializing = true;
    try {
      console.log("[PdfService] 🚀 Lançando nova instância do Chrome...");
      
      this.browser = await puppeteer.launch({ 
        headless: true,
        pipe: true, // IMPORTANTE: Corrige o erro ECONNRESET e é mais rápido
        args: [
          '--no-sandbox', 
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run'
        ]
      });
      return this.browser;
    } catch (error) {
      console.error("[PdfService] Erro fatal ao iniciar Puppeteer:", error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  private scheduleBrowserClose() {
    if (this.closeTimer) clearTimeout(this.closeTimer);
    // Fecha após 10 minutos de inatividade
    this.closeTimer = setTimeout(async () => {
      if (this.browser) {
        console.log("[PdfService] 💤 Fechando navegador por inatividade...");
        await this.browser.close();
        this.browser = null;
      }
    }, 600 * 1000); 
  }

  private async getLogoBase64(): Promise<string> {
    if (this.logoCache) return this.logoCache;
    try {
      let logoPath = path.join(__dirname, '..', 'assets', 'oppus.png');
      try { await fs.access(logoPath); } catch { logoPath = path.join(process.cwd(), 'src', 'assets', 'oppus.png'); }
      const imageBuffer = await fs.readFile(logoPath);
      this.logoCache = `data:image/png;base64,${imageBuffer.toString('base64')}`;
      return this.logoCache;
    } catch (error) { return ""; }
  }

  public async gerarPdfOrcamento(evento: any): Promise<Buffer> {
    // 1. Dados
    const logoBase64 = await this.getLogoBase64();
    const totalItens = evento.itens?.reduce((acc: number, item: any) => acc + (Number(item.quantidade || 0) * Number(item.valor_unitario || 0)), 0) || 0;
    const valorTotalOrcamento = Number(evento.valor) || totalItens;
    const clienteNome = evento.cliente?.nome_fantasia || evento.cliente?.razao_social || 'Cliente';
    const clienteDoc = formatDocumento(evento.cliente?.cnpj);
    const clienteEndereco = formatEnderecoCompleto(evento.cliente?.endereco);
    const clienteTel = formatTelefone(evento.cliente?.telefone_empresa);
    const responsavelNome = evento.usuario?.nome;
    const tipoEventoNome = evento.tipo_evento?.nome;
    const dataEmissao = formatDate(evento.data);

    // 2. HTML Otimizado
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: sans-serif; padding: 40px; color: #1f2937; margin: 0; }
        .header { display: flex; justify-content: space-between; border-bottom: 1px solid #e5e7eb; padding-bottom: 20px; }
        .brand-red { color: #e30613; }
        .badge { background-color: #e30613; color: white; padding: 5px 20px; font-weight: bold; font-size: 24px; display: inline-block; }
        .section-title { background-color: #f3f4f6; border-left: 4px solid #e30613; padding: 5px 15px; font-weight: bold; margin-top: 20px; text-transform: uppercase; font-size: 14px; }
        .grid { display: grid; grid-template-columns: 140px 1fr; gap: 5px; margin-top: 10px; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th { text-align: left; font-size: 12px; color: #6b7280; padding: 8px; border-bottom: 1px solid #e5e7eb; }
        td { padding: 8px; font-size: 14px; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
        .text-right { text-align: right; }
        .footer { display: flex; justify-content: space-between; margin-top: 20px; border-top: 1px solid #e5e7eb; padding-top: 10px; align-items: flex-end; }
        .total-val { font-size: 30px; font-weight: bold; color: #e30613; line-height: 1; }
        .assinatura { margin-top: 60px; text-align: center; }
        .assinatura-line { border-top: 1px solid #9ca3af; width: 60%; margin: 0 auto; padding-top: 10px; }
        .text-xs { font-size: 12px; color: #9ca3af; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
           ${logoBase64 ? `<img src="${logoBase64}" width="160" />` : '<h1 class="brand-red">OPPUS</h1>'}
           <div style="font-size: 12px; color: #6b7280; margin-top:5px;">
             <b>Oppus Eventos e Marketing Promocional</b><br>Priscila Candida do Nascimento Batista
           </div>
        </div>
        <div class="text-right">
          <div class="badge">ORÇAMENTO</div>
          <p style="margin: 5px 0 0 0; font-size: 14px; color: #4b5563;">Nº: <b>${evento.codigo || '-'}</b></p>
        </div>
      </div>

      <div class="section-title">Informações do Cliente</div>
      <div class="grid">
        <b>CLIENTE:</b> <span>${clienteNome}</span>
        ${clienteDoc ? `<b>CNPJ/CPF:</b> <span>${clienteDoc}</span>` : ''}
        ${clienteEndereco ? `<b>ENDEREÇO:</b> <span>${clienteEndereco}</span>` : ''}
        ${clienteTel ? `<b>TELEFONE:</b> <span>${clienteTel}</span>` : ''}
        ${responsavelNome ? `<b>RESPONSÁVEL:</b> <span>${responsavelNome}</span>` : ''}
        ${tipoEventoNome ? `<b>TIPO EVENTO:</b> <span>${tipoEventoNome}</span>` : ''}
      </div>

      <div class="section-title">Serviços Incluídos</div>
      <table>
        <thead>
          <tr>
            <th style="padding-left: 15px;">DESCRIÇÃO</th>
            <th class="text-right">QTD.</th>
            <th class="text-right">UNIT.</th>
            <th class="text-right" style="padding-right: 15px;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${evento.itens?.map((item: any) => {
             const titulo = [formatDate(item.data), item.descricao].filter(Boolean).join(' - ');
             return `
             <tr>
               <td style="padding-left: 15px;">
                 <b>${titulo || 'Item sem descrição'}</b>
                 ${item.tipo_unidade ? `<div style="font-size: 12px; color: #6b7280;">${item.tipo_unidade}</div>` : ''}
                 ${item.uniforme ? `<div style="font-size: 12px; color: #e30613;">Uniforme: ${item.uniforme.nome}</div>` : ''}
               </td>
               <td class="text-right">${item.quantidade || '-'}</td>
               <td class="text-right">${formatCurrency(item.valor_unitario)}</td>
               <td class="text-right" style="font-weight: bold; padding-right: 15px;">
                 ${formatCurrency((item.quantidade||0)*(item.valor_unitario||0))}
               </td>
             </tr>`;
          }).join('') || '<tr><td colspan="4" style="text-align:center; padding:20px; color:#9ca3af;">Nenhum item.</td></tr>'}
        </tbody>
      </table>

      <div class="footer">
        <div>
          ${dataEmissao ? `<div style="font-size:10px; font-weight:bold; color:#9ca3af;">EMISSÃO</div><div style="font-size:14px;">${dataEmissao}</div>` : ''}
        </div>
        <div class="text-right">
          <div style="font-size:14px; font-weight:500; color:#4b5563;">TOTAL GERAL</div>
          <div class="total-val">${formatCurrency(valorTotalOrcamento)}</div>
        </div>
      </div>

      <div class="assinatura">
        <div class="assinatura-line">
           <b>Priscila Cândida do Nascimento Batista</b><br>
           <span class="text-xs">OPPUS EVENTOS & MARKETING PROMOCIONAL</span>
        </div>
      </div>
    </body>
    </html>
    `;

    // 3. Renderização
    const browser = await this.getBrowserInstance();
    let page = null;

    try {
      page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'load' }); // load é rápido aqui

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '0', bottom: '0', left: '0', right: '0' }
      });

      return Buffer.from(pdfBuffer);

    } finally {
      if (page) await page.close();
      this.scheduleBrowserClose();
    }
  }
}

export default new PdfService();