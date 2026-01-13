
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

  // src/services/PdfService.ts

  public async gerarPdfOrcamento(evento: any): Promise<Buffer> {
    // 1. Dados e Formatação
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
        /* Define a altura total para empurrar o rodapé para baixo */
        html, body {
            height: 100%;
            margin: 0;
        }
        body { 
            font-family: sans-serif; 
            padding: 40px; 
            color: #1f2937; 
            box-sizing: border-box;
            display: flex; 
            flex-direction: column; 
        }
        
        /* O conteúdo principal cresce para ocupar o espaço */
        .content-wrapper {
            flex: 1;
        }

        .header { display: flex; justify-content: space-between; border-bottom: 1px solid #e5e7eb; padding-bottom: 20px; }
        .brand-red { color: #e30613; }
        .badge { background-color: #e30613; color: white; padding: 5px 20px; font-weight: bold; font-size: 24px; display: inline-block; }
        .section-title { background-color: #f3f4f6; border-left: 4px solid #e30613; padding: 5px 15px; font-weight: bold; margin-top: 20px; text-transform: uppercase; font-size: 14px; }
        .grid { display: grid; grid-template-columns: 140px 1fr; gap: 5px; margin-top: 10px; font-size: 14px; }
        
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th { text-align: left; font-size: 12px; color: #6b7280; padding: 8px; border-bottom: 1px solid #e5e7eb; }
        td { padding: 8px; font-size: 14px; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
        
        .text-right { text-align: right; }
        .text-xs { font-size: 12px; color: #9ca3af; }

        /* Rodapé fixado no final da página (visualmente) */
        .footer-wrapper {
            margin-top: auto; /* Empurra para o final da folha */
            padding-top: 40px;
            page-break-inside: avoid; /* Evita quebra entre total e assinatura */
        }

        .total-section { 
            display: flex; 
            justify-content: space-between; 
            border-top: 1px solid #e5e7eb; 
            padding-top: 10px; 
            align-items: flex-end; 
        }

        /* Ajuste do tamanho da fonte do valor total */
        .total-val { 
            font-size: 20px; /* Reduzido de 30px */
            font-weight: bold; 
            color: #e30613; 
            line-height: 1; 
        }

        .assinatura { margin-top: 80px; text-align: center; }
        .assinatura-line { border-top: 1px solid #9ca3af; width: 60%; margin: 0 auto; padding-top: 10px; }
      </style>
    </head>
    <body>
      
      <div class="content-wrapper">
          <div class="header">
            <div>
               ${logoBase64 ? `<img src="${logoBase64}" width="160" />` : '<h1 class="brand-red">OPPUS</h1>'}
               <div style="font-size: 12px; color: #6b7280; margin-top:5px;">
                 <b>Oppus Eventos e Marketing Promocional</b>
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
                     <div style="white-space: pre-wrap; color: #000000;">${titulo || 'Item sem descrição'}</div>
                     
                     ${item.tipo_unidade ? `<div style="font-size: 12px; color: #000000; white-space: pre-wrap; margin-top: 2px;">${item.tipo_unidade}</div>` : ''}
                     ${item.uniforme ? `<div style="font-size: 12px; color: #000000; margin-top: 2px;">Uniforme: ${item.uniforme.nome}</div>` : ''}
                   </td>
                   <td class="text-right" style="vertical-align: top;">${item.quantidade || '-'}</td>
                   <td class="text-right" style="vertical-align: top;">${formatCurrency(item.valor_unitario)}</td>
                   <td class="text-right" style="font-weight: bold; padding-right: 15px; vertical-align: top;">
                     ${formatCurrency((item.quantidade||0)*(item.valor_unitario||0))}
                   </td>
                 </tr>`;
              }).join('') || '<tr><td colspan="4" style="text-align:center; padding:20px; color:#9ca3af;">Nenhum item.</td></tr>'}
            </tbody>
          </table>
      </div>

      <div class="footer-wrapper">
          <div class="total-section">
            <div>
              ${dataEmissao ? `<div style="font-size:10px; font-weight:bold; color:#9ca3af;">EMISSÃO</div><div style="font-size:14px;">${dataEmissao}</div>` : ''}
            </div>
            <div class="text-right">
              <div style="font-size:14px; font-weight:500; color:#4b5563;">INVESTIMENTO TOTAL</div>
              <div class="total-val">${formatCurrency(valorTotalOrcamento)}</div>
            </div>
          </div>

          <div class="assinatura">
            <div class="assinatura-line">
               <b>Priscila Cândida do Nascimento Batista</b><br>
               <span class="text-xs">OPPUS EVENTOS & MARKETING PROMOCIONAL</span>
            </div>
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
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' }); // networkidle0 garante carregamento completo

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        // Ajustei as margens no PDF para o CSS funcionar melhor
        margin: { top: '0', bottom: '0', left: '0', right: '0' }
      });

      return Buffer.from(pdfBuffer);

    } finally {
      if (page) await page.close();
      this.scheduleBrowserClose();
    }
  }

  /**
   * Gera o Relatório Detalhado de Fechamento do Evento
   */
  public async gerarPdfRelatorio(evento: any): Promise<Buffer> {
    // --- 1. Helpers Locais de Formatação ---
    const formatTime = (dateInput: Date | string | null | undefined) => {
      if (!dateInput) return '-';
      try {
        const d = typeof dateInput === 'string'
          ? new Date(dateInput.includes('T') ? dateInput : `1970-01-01T${dateInput}Z`) // Trata TIME ou DATETIME
          : dateInput;
        // Ajuste para exibir horário local ou UTC conforme sua regra de negócio. 
        // Aqui extraímos apenas HH:mm
        return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
      } catch (e) { return '-'; }
    };

    const diffMinutes = (start: Date | string, end: Date | string) => {
      if (!start || !end) return 0;
      const d1 = new Date(typeof start === 'string' ? `1970-01-01T${start}Z` : start).getTime();
      const d2 = new Date(typeof end === 'string' ? `1970-01-01T${end}Z` : end).getTime();
      return Math.round((d2 - d1) / 60000);
    };

    // --- 2. Preparação dos Dados e Cálculos ---
    const logoBase64 = await this.getLogoBase64();

    // Dados do Evento
    const clienteNome = evento.cliente?.nome_fantasia || 'Cliente';
    const clienteDoc = formatDocumento(evento.cliente?.cnpj);
    const previsaoRecebimento = formatDate(evento.previsao_recebimento);
    const valorEvento = Number(evento.valor || 0);

    // Cálculos de Promotoras
    let totalCustoPromotoras = 0;

    // Mapeamento para facilitar o HTML
    const listaPromotoras = evento.detalhesPromotoras?.map((alocacao: any) => {
      let totalReceberPromotora = 0;
      const nome = alocacao.promotora?.nome || 'Promotora';
      const previsaoPagamento = formatDate(alocacao.data_pagamento);

      // Filtra fotos enviadas por esta promotora (baseado na lista geral de fotos do evento)
      const qtdFotos = evento.fotos?.filter((f: any) => f.promotora_id_upload === alocacao.promotora_id).length || 0;

      const diariasFormatadas = alocacao.diarias?.map((dia: any) => {
        const valorDia = Number(dia.cache_dia || 0);
        let totalDia = valorDia;

        // Processa Ajustes (Gasto Extra (+) ou Desconto (-))
        const ajustesDescricao: string[] = [];
        dia.ajustes?.forEach((ajuste: any) => {
          const valAjuste = Number(ajuste.valor || 0);
          if (ajuste.tipo === 'gasto_extra') {
            totalDia += valAjuste;
            ajustesDescricao.push(`+ ${formatCurrency(valAjuste)} (${ajuste.descricao})`);
          } else { // desconto
            totalDia -= valAjuste;
            ajustesDescricao.push(`- ${formatCurrency(valAjuste)} (${ajuste.descricao})`);
          }
        });

        totalReceberPromotora += totalDia;

        // Dados de Intervalo
        let intervaloTexto = 'Não';
        if (dia.teve_intervalo) {
          const minutos = diffMinutes(dia.horario_inicio_intervalo, dia.horario_fim_intervalo);
          intervaloTexto = `${formatTime(dia.horario_inicio_intervalo)} às ${formatTime(dia.horario_fim_intervalo)} (${minutos} min)`;
        }

        // Formulários
        const respondeuFormulario = dia.respostas_formulario?.length > 0 ? 'Sim' : 'Não';

        return {
          data: formatDate(dia.data_trabalho),
          entradaPrev: formatTime(dia.horario_inicio_previsto),
          entradaReal: formatTime(dia.horario_entrada),
          saidaPrev: formatTime(dia.horario_fim_previsto),
          saidaReal: formatTime(dia.horario_saida),
          intervalo: intervaloTexto,
          valorBase: valorDia,
          ajustes: ajustesDescricao.join(', '),
          respondeuForm: respondeuFormulario
        };
      }) || [];

      totalCustoPromotoras += totalReceberPromotora;

      return {
        nome,
        previsaoPagamento,
        totalReceber: totalReceberPromotora,
        qtdFotos,
        diarias: diariasFormatadas
      };
    }) || [];

    // Cálculos de Fornecedores
    let totalCustoFornecedores = 0;
    const listaFornecedores = evento.detalhesFornecedores?.map((assoc: any) => {
      const valor = Number(assoc.valor || 0);
      totalCustoFornecedores += valor;

      const itens = assoc.itens_entrega?.map((item: any) =>
        `${item.nome_produto} (${item.entregue ? 'Entregue' : 'Pendente'})`
      ).join(', ') || 'Sem itens listados';

      return {
        nome: assoc.fornecedor?.nome || 'Fornecedor',
        previsaoPagamento: formatDate(assoc.data_previsao_pagamento),
        itens,
        valor
      };
    }) || [];

    // Totais Finais
    const lucroBruto = valorEvento - (totalCustoPromotoras + totalCustoFornecedores);
    const taxaFiscal = Math.max(0, lucroBruto * 0.15); // 15% sobre o lucro bruto positivo
    const lucroLiquido = lucroBruto - taxaFiscal;

    // --- 3. Construção do HTML ---
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: sans-serif; padding: 30px; color: #1f2937; margin: 0; font-size: 12px; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #e30613; padding-bottom: 15px; margin-bottom: 20px; }
        .brand-red { color: #e30613; }
        .badge-relatorio { background-color: #374151; color: white; padding: 5px 15px; font-weight: bold; font-size: 18px; display: inline-block; border-radius: 4px; }
        
        .section-header { background-color: #f3f4f6; color: #111827; padding: 8px 10px; font-weight: bold; border-left: 5px solid #e30613; margin-top: 20px; text-transform: uppercase; font-size: 13px; }
        
        .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 10px 0; }
        .info-item { margin-bottom: 4px; }
        .info-label { font-weight: bold; color: #4b5563; }

        /* Tabelas */
        table { width: 100%; border-collapse: collapse; margin-top: 5px; margin-bottom: 15px; }
        th { background-color: #f9fafb; text-align: left; font-size: 11px; color: #6b7280; padding: 6px; border-bottom: 1px solid #e5e7eb; font-weight: 600; }
        td { padding: 6px; font-size: 11px; border-bottom: 1px solid #f3f4f6; vertical-align: top; color: #374151; }
        
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .font-bold { font-weight: bold; }
        .text-red { color: #e30613; }
        .text-green { color: #059669; }

        /* Card da Promotora */
        .promotora-container { border: 1px solid #e5e7eb; border-radius: 6px; margin-bottom: 15px; overflow: hidden; page-break-inside: avoid; }
        .promotora-header { background-color: #f9fafb; padding: 8px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
        .promotora-name { font-weight: bold; font-size: 13px; }
        .promotora-meta { font-size: 11px; color: #6b7280; }

        .financeiro-box { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin-top: 30px; page-break-inside: avoid; }
        .financeiro-row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dotted #cbd5e1; }
        .financeiro-row.final { border-bottom: none; border-top: 2px solid #94a3b8; margin-top: 10px; padding-top: 10px; font-size: 16px; font-weight: bold; }
        
        .ajuste-tag { display: inline-block; font-size: 10px; background: #fee2e2; color: #991b1b; padding: 2px 4px; border-radius: 3px; margin-top: 2px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
           ${logoBase64 ? `<img src="${logoBase64}" width="140" />` : '<h2 class="brand-red">OPPUS</h2>'}
           <div style="font-size: 10px; color: #6b7280; margin-top:4px;">
             <b>Relatório de Fechamento</b><br>Gerado em: ${new Date().toLocaleDateString('pt-BR')}
           </div>
        </div>
        <div class="text-right">
          <div class="badge-relatorio">RELATÓRIO FINAL</div>
          <p style="margin: 5px 0 0 0; font-size: 12px;">Evento: <b>${evento.codigo}</b></p>
          <div style="font-size: 11px; color: #6b7280;">Status: ${evento.status}</div>
        </div>
      </div>

      <div class="section-header">DADOS DO EVENTO</div>
      <div class="info-grid">
        <div>
            <div class="info-item"><span class="info-label">CLIENTE:</span> ${clienteNome}</div>
            <div class="info-item"><span class="info-label">CNPJ/CPF:</span> ${clienteDoc || '-'}</div>
            <div class="info-item"><span class="info-label">TIPO:</span> ${evento.tipo_evento?.nome || '-'}</div>
        </div>
        <div class="text-right">
             <div class="info-item"><span class="info-label">VALOR CONTRATO:</span> <span class="font-bold">${formatCurrency(valorEvento)}</span></div>
             <div class="info-item"><span class="info-label">PREV. RECEBIMENTO:</span> ${previsaoRecebimento || '-'}</div>
        </div>
      </div>

      <div class="section-header">EQUIPE E DIÁRIAS (${listaPromotoras.length})</div>
      <div style="margin-top: 10px;">
        ${listaPromotoras.map((p: { nome: any; qtdFotos: any; previsaoPagamento: any; totalReceber: number | null | undefined; diarias: any[]; }) => `
          <div class="promotora-container">
            <div class="promotora-header">
                <div>
                    <span class="promotora-name">${p.nome}</span>
                    <span class="promotora-meta"> | Fotos: <b>${p.qtdFotos}</b></span>
                </div>
                <div class="text-right">
                    <div class="promotora-meta">Pagamento: ${p.previsaoPagamento || 'Pendente'}</div>
                    <div style="font-weight:bold; color: #e30613;">Total: ${formatCurrency(p.totalReceber)}</div>
                </div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th width="12%">Data</th>
                        <th width="10%">Entrada<br>(Prev/Real)</th>
                        <th width="10%">Saída<br>(Prev/Real)</th>
                        <th>Intervalo</th>
                        <th width="8%" class="text-center">Form</th>
                        <th>Ajustes / Obs</th>
                        <th width="12%" class="text-right">Valor Dia</th>
                    </tr>
                </thead>
                <tbody>
                    ${p.diarias.map(d => `
                    <tr>
                        <td>${d.data}</td>
                        <td>${d.entradaPrev}<br><span style="color:#4b5563">${d.entradaReal}</span></td>
                        <td>${d.saidaPrev}<br><span style="color:#4b5563">${d.saidaReal}</span></td>
                        <td>${d.intervalo}</td>
                        <td class="text-center">${d.respondeuForm}</td>
                        <td>
                            ${d.ajustes ? `<div class="ajuste-tag">${d.ajustes}</div>` : '-'}
                        </td>
                        <td class="text-right font-bold">${formatCurrency(d.valorBase)}</td>
                    </tr>
                    `).join('')}
                </tbody>
            </table>
          </div>
        `).join('')}
        ${listaPromotoras.length === 0 ? '<div class="text-center" style="padding:10px; color:#9ca3af">Nenhuma promotora alocada.</div>' : ''}
      </div>

      <div class="section-header">FORNECEDORES E CUSTOS (${listaFornecedores.length})</div>
      <table>
        <thead>
            <tr>
                <th width="30%">Fornecedor</th>
                <th>Itens Entregues</th>
                <th width="15%">Prev. Pagamento</th>
                <th width="15%" class="text-right">Valor</th>
            </tr>
        </thead>
        <tbody>
            ${listaFornecedores.map((f: { nome: any; itens: any; previsaoPagamento: any; valor: number | null | undefined; }) => `
            <tr>
                <td class="font-bold">${f.nome}</td>
                <td>${f.itens}</td>
                <td>${f.previsaoPagamento || '-'}</td>
                <td class="text-right font-bold">${formatCurrency(f.valor)}</td>
            </tr>
            `).join('')}
            ${listaFornecedores.length === 0 ? '<tr><td colspan="4" class="text-center">Nenhum fornecedor vinculado.</td></tr>' : ''}
        </tbody>
      </table>

      <div class="financeiro-box">
         <div style="text-align:center; font-weight:bold; margin-bottom:15px; font-size:14px; text-transform:uppercase;">Demonstrativo de Resultado</div>
         
         <div class="financeiro-row">
            <span>(+) Receita do Evento</span>
            <span>${formatCurrency(valorEvento)}</span>
         </div>
         <div class="financeiro-row" style="color: #b91c1c;">
            <span>(-) Custos com Equipe (Promotoras)</span>
            <span>${formatCurrency(totalCustoPromotoras)}</span>
         </div>
         <div class="financeiro-row" style="color: #b91c1c;">
            <span>(-) Custos com Fornecedores</span>
            <span>${formatCurrency(totalCustoFornecedores)}</span>
         </div>
         
         <div class="financeiro-row" style="border-top: 1px solid #cbd5e1; margin-top:5px; padding-top:5px; font-weight:bold;">
            <span>(=) Lucro Bruto</span>
            <span>${formatCurrency(lucroBruto)}</span>
         </div>

         <div class="financeiro-row" style="color: #b91c1c;">
            <span>(-) Impostos / Taxa Fiscal (15%)</span>
            <span>${formatCurrency(taxaFiscal)}</span>
         </div>

         <div class="financeiro-row final">
            <span>(=) LUCRO LÍQUIDO</span>
            <span style="color: ${lucroLiquido >= 0 ? '#059669' : '#dc2626'};">${formatCurrency(lucroLiquido)}</span>
         </div>
      </div>

      <div class="text-center" style="margin-top: 40px; color: #9ca3af; font-size: 10px;">
        Documento gerado automaticamente pelo sistema Oppus.
      </div>
    </body>
    </html>
    `;

    // --- 4. Renderização do PDF ---
    const browser = await this.getBrowserInstance();
    let page = null;

    try {
      page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'load' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' }
      });

      return Buffer.from(pdfBuffer);

    } finally {
      if (page) await page.close();
      this.scheduleBrowserClose();
    }
  }
}

export default new PdfService();