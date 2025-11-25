import puppeteer from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';

// ... (funções auxiliares formatCurrency e formatDate mantidas igual) ...
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const formatDate = (dateInput: Date | string) => {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

class PdfService {
  
  private async getLogoBase64(): Promise<string> {
    try {
      const logoPath = path.resolve(process.cwd(), 'src', 'assets', 'oppus.png');
      const imageBuffer = await fs.readFile(logoPath);
      return `data:image/png;base64,${imageBuffer.toString('base64')}`;
    } catch (error) {
      return ""; 
    }
  }

  public async gerarPdfOrcamento(evento: any, outputPath: string): Promise<void> {
    const logoBase64 = await this.getLogoBase64();
    
    const totalItens = evento.itens?.reduce((acc: number, item: any) => {
      return acc + (Number(item.quantidade) * Number(item.valor_unitario));
    }, 0) || 0;
    
    const valorTotal = Number(evento.valor) || totalItens;

    // --- AJUSTES DE CSS PARA CABER EM 1 PÁGINA ---
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');
        body { font-family: 'Inter', sans-serif; -webkit-print-color-adjust: exact; }
      </style>
    </head>
    <body class="bg-white p-8">
      
      <div class="max-w-[794px] mx-auto flex flex-col min-h-[950px]">
        
        <header class="flex justify-between items-start pb-4 border-b border-gray-200">
          <div>
            ${logoBase64 ? `<img src="${logoBase64}" alt="Logo" class="w-32" />` : '<h1 class="text-2xl font-bold">OPPUS</h1>'}
            <div class="mt-2 text-xs text-gray-600">
              <p>Oppus Eventos e Marketing Promocional</p>
              <p>Priscila Candida do Nascimento Batista</p>
            </div>
          </div>
          <div class="text-right">
            <div class="bg-[#e30613] text-white font-bold text-2xl px-6 py-2 shadow-sm inline-block">
              ORÇAMENTO
            </div>
            <p class="text-sm text-gray-700 font-medium mt-2">
              Nº: ${evento.codigo || 'N/A'}
            </p>
          </div>
        </header>

        <section class="mt-6">
          <h3 class="text-base font-bold text-gray-800 bg-gray-200 px-4 py-1.5 w-full uppercase">
            Informações do Cliente
          </h3>
          <div class="mt-3 px-4 grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <div class="flex flex-col gap-1 text-gray-800 font-bold">
              <p>CLIENTE:</p>
              <p>CNPJ:</p>
              <p>ENDEREÇO:</p>
              <p>TELEFONE:</p>
              <p>TIPO DE EVENTO:</p>
            </div>
            <div class="flex flex-col gap-1 text-gray-700">
              <p>${evento.cliente?.nome_fantasia || 'N/A'}</p>
              <p>${evento.cliente?.cnpj || 'N/A'}</p>
              <p>${evento.cliente?.endereco ? `${evento.cliente.endereco.logradouro}, ${evento.cliente.endereco.bairro}` : 'N/A'}</p>
              <p>${evento.cliente?.telefone_empresa || 'N/A'}</p>
              <p>${evento.tipo_evento?.nome || 'N/A'}</p>
            </div>
          </div>
        </section>

        <section class="mt-6 flex-grow">
          <h3 class="text-base font-bold text-gray-800 bg-gray-200 px-4 py-1.5 w-full uppercase">
            Serviços Incluídos
          </h3>
          <table class="w-full text-left mt-3 border-collapse">
            <thead class="bg-gray-100 border-b-2 border-gray-300">
              <tr>
                <th class="p-2 text-xs font-semibold text-gray-700">DESCRIÇÃO</th>
                <th class="p-2 text-xs font-semibold text-gray-700 text-right">QTD.</th>
                <th class="p-2 text-xs font-semibold text-gray-700 text-right">UN.</th>
                <th class="p-2 text-xs font-semibold text-gray-700 text-right">VLR. UNIT.</th>
                <th class="p-2 text-xs font-semibold text-gray-700 text-right">TOTAL</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              ${evento.itens && evento.itens.length > 0 ? evento.itens.map((item: any) => `
                <tr>
                  <td class="p-2 text-xs text-gray-800">${item.descricao}</td>
                  <td class="p-2 text-xs text-gray-600 text-right">${item.quantidade}</td>
                  <td class="p-2 text-xs text-gray-600 text-right">${item.tipo_unidade}</td>
                  <td class="p-2 text-xs text-gray-600 text-right">${formatCurrency(Number(item.valor_unitario))}</td>
                  <td class="p-2 text-xs text-gray-800 font-medium text-right">${formatCurrency(Number(item.quantidade) * Number(item.valor_unitario))}</td>
                </tr>
              `).join('') : `
                <tr><td colspan="5" class="p-4 text-center text-gray-500 text-xs">Nenhum item cadastrado.</td></tr>
              `}
            </tbody>
          </table>
        </section>

        <footer class="flex justify-between items-end mt-6 pt-4 border-t-2 border-gray-300">
          <div>
            <p class="text-xs font-bold text-gray-700">DATA DO EVENTO</p>
            <p class="text-xs text-gray-800">${formatDate(evento.data_inicio)}</p>
          </div>
          <div class="text-right">
            <p class="text-base font-medium text-gray-800">TOTAL GERAL:</p>
            <p class="text-3xl font-bold text-[#e30613]">
              ${formatCurrency(valorTotal)}
            </p>
          </div>
        </footer>

      </div>
    </body>
    </html>
    `;

    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      // Margens do PDF (mantive seguras)
      margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' }
    });

    await browser.close();
  }
}

export default new PdfService();