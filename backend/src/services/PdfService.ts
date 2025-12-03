import puppeteer from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const formatDate = (dateInput: Date | string | null | undefined) => {
  if (!dateInput) return 'N/A';
  
  try {
    let d: Date;

    // Verifica se é uma string antes de chamar .includes()
    if (typeof dateInput === 'string') {
        // Se tem 'T' (ISO completo) usa direto, senão adiciona hora UTC
        d = new Date(dateInput.includes('T') ? dateInput : `${dateInput}T00:00:00Z`);
    } else {
        // Se já é um objeto Date, usa direto
        d = dateInput;
    }

    return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

class PdfService {
  
  private async getLogoBase64(): Promise<string> {
    try {
      let logoPath = path.join(__dirname, '..', 'assets', 'oppus.png');
      // Verifica se existe
      try {
        await fs.access(logoPath);
      } catch {
        console.warn(`[PdfService] Logo não encontrado em ${logoPath}, tentando caminho da raiz...`);
        logoPath = path.join(process.cwd(), 'src', 'assets', 'oppus.png');
      }

      console.log(`[PdfService] Carregando logo de: ${logoPath}`);
      
      const imageBuffer = await fs.readFile(logoPath);
      return `data:image/png;base64,${imageBuffer.toString('base64')}`;
    } catch (error) {
      console.error("[PdfService] Erro crítico ao carregar logo:", error);
      return ""; // Retorna vazio para não quebrar o PDF, mas loga o erro
    }
  }

  public async gerarPdfOrcamento(evento: any, outputPath: string): Promise<void> {
    const logoBase64 = await this.getLogoBase64();
    
    // Recalcula o total se o evento não tiver o valor salvo (fallback)
    const totalItens = evento.itens?.reduce((acc: number, item: any) => {
      return acc + (Number(item.quantidade || 0) * Number(item.valor_unitario || 0));
    }, 0) || 0;
    
    const valorTotal = Number(evento.valor) || totalItens;

    // --- HTML ESTRUTURADO IGUAL AO REACT ---
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');
        body { 
            font-family: 'Inter', sans-serif; 
            -webkit-print-color-adjust: exact; 
            print-color-adjust: exact;
            background-color: white;
        }
        /* Classe crucial para quebra de linha em Description/Details */
        .whitespace-pre-line {
            white-space: pre-line;
        }
        /* Ajuste de tabela para evitar quebras feias */
        tr { page-break-inside: avoid; }
      </style>
    </head>
    <body class="p-10">
      
      <div class="max-w-[794px] mx-auto flex flex-col min-h-[950px]">
        
        <header class="flex justify-between items-start pb-6">
          <div>
            ${logoBase64 ? `<img src="${logoBase64}" alt="Logo" class="w-40" />` : '<h1 class="text-2xl font-bold">OPPUS</h1>'}
            <div class="mt-2 text-xs text-gray-600">
              <p>Oppus Eventos e Marketing Promocional</p>
              <p>Priscila Candida do Nascimento Batista</p>
            </div>
          </div>
          <div class="text-right">
            <div class="bg-[#e30613] text-white font-bold text-3xl px-6 py-2 shadow-sm inline-block">
              ORÇAMENTO
            </div>
            <p class="text-sm text-gray-700 font-medium mt-2">
              Nº DO ORÇAMENTO: ${evento.codigo || 'N/A'}
            </p>
          </div>
        </header>

        <section class="mt-10">
          <h3 class="text-lg font-bold text-gray-800 bg-gray-200 px-4 py-2 w-full border-l-4 border-[#e30613]">
            INFORMAÇÕES DO CLIENTE
          </h3>
          <div class="mt-4 px-4 grid grid-cols-[140px_1fr] gap-y-1 text-sm">
            <div class="flex gap-2">
                <span class="font-bold text-gray-800 w-32">CLIENTE:</span>
                <span class="text-gray-700">${evento.cliente?.nome_fantasia || 'N/A'}</span>
            </div>
            <div class="flex gap-2">
                <span class="font-bold text-gray-800 w-32">CNPJ:</span>
                <span class="text-gray-700">${evento.cliente?.cnpj || 'N/A'}</span>
            </div>
            <div class="flex gap-2">
                <span class="font-bold text-gray-800 w-32">ENDEREÇO:</span>
                <span class="text-gray-700">
                    ${evento.cliente?.endereco ? `${evento.cliente.endereco.logradouro || ''}, ${evento.cliente.endereco.bairro || ''} ${evento.cliente.endereco.cidade || ''}-${evento.cliente.endereco.estado || ''}` : 'N/A'}
                </span>
            </div>
            <div class="flex gap-2">
                <span class="font-bold text-gray-800 w-32">TELEFONE:</span>
                <span class="text-gray-700">${evento.cliente?.telefone_empresa || 'N/A'}</span>
            </div>
            <div class="flex gap-2">
                <span class="font-bold text-gray-800 w-32">TIPO DE EVENTO:</span>
                <span class="text-gray-700">${evento.tipo_evento?.nome || 'N/A'}</span>
            </div>
          </div>
        </section>

        <section class="mt-10 flex-grow">
          <h3 class="text-lg font-bold text-gray-800 bg-gray-200 px-4 py-2 w-full border-l-4 border-[#e30613]">
            SERVIÇOS INCLUÍDOS
          </h3>
          <table class="w-full text-left mt-4 border-collapse">
            <thead class="bg-gray-100 border-b-2 border-gray-300">
              <tr>
                <th class="p-2 text-xs font-bold text-gray-600 w-24 align-top">DATA</th>
                <th class="p-2 text-xs font-bold text-gray-600 align-top">DESCRIÇÃO</th>
                <th class="p-2 text-xs font-bold text-gray-600 text-right align-top w-32">DETALHES</th>
                <th class="p-2 text-xs font-bold text-gray-600 text-right align-top w-16">QTD.</th>
                <th class="p-2 text-xs font-bold text-gray-600 text-right align-top w-24">VLR. UNIT.</th>
                <th class="p-2 text-xs font-bold text-gray-600 text-right align-top w-24">TOTAL</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              ${evento.itens && evento.itens.length > 0 ? evento.itens.map((item: any) => `
                <tr>
                  <td class="p-2 text-sm text-gray-800 align-top">
                    ${formatDate(item.data)}
                  </td>
                  <td class="p-2 text-sm text-gray-800 align-top whitespace-pre-line">
                    ${item.descricao}
                  </td>
                  <td class="p-2 text-xs text-gray-600 text-right align-top whitespace-pre-line">
                    ${item.tipo_unidade}
                  </td>
                  <td class="p-2 text-sm text-gray-600 text-right align-top">
                    ${item.quantidade}
                  </td>
                  <td class="p-2 text-sm text-gray-600 text-right align-top">
                    ${formatCurrency(Number(item.valor_unitario))}
                  </td>
                  <td class="p-2 text-sm text-gray-800 font-medium text-right align-top">
                    ${formatCurrency(Number(item.quantidade) * Number(item.valor_unitario))}
                  </td>
                </tr>
              `).join('') : `
                <tr><td colspan="6" class="p-8 text-center text-sm text-gray-500 italic">Nenhum item incluído neste orçamento.</td></tr>
              `}
            </tbody>
          </table>
        </section>

        <footer class="flex justify-between items-end mt-16 pt-8 border-t-2 border-gray-300">
          <div>
            <p class="text-xs font-bold text-gray-500 mb-1">DATA DE EMISSÃO</p>
            <p class="text-sm text-gray-800">${formatDate(evento.data)}</p>
            <div class="mt-4 text-[10px] text-gray-400">
              <p>Documento gerado eletronicamente.</p>
            </div>
          </div>
          <div class="text-right">
            <p class="text-lg font-medium text-gray-800 mb-1">TOTAL GERAL:</p>
            <p class="text-4xl font-bold text-[#e30613]">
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
      // Args recomendados para rodar em containers (Docker) sem problemas
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // waitUntil: 'networkidle0' garante que imagens e fontes carreguem
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' }
    });

    await browser.close();
  }
}

export default new PdfService();