import { PrinterIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type ClienteInterface } from '@/types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';

import logoOppus from '../../../../assets/oppus.png';

const formatCurrency = (value: number | null | undefined) => {
  const numericValue = Number(value || 0);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(numericValue);
};

const formatDate = (dateString: string | null | undefined) => {
  if (!dateString) return 'N/A';
  try {
    // Garante que a string seja tratada como data ISO simples YYYY-MM-DD
    // Adicionando o sufixo de hora T00:00:00Z para forçar interpretação UTC se necessário
    // Mas se já vier completo, usa direto.
    const datePart = dateString.includes('T') ? dateString.split('T')[0] : dateString;
    const [year, month, day] = datePart.split('-').map(Number);
    
    if (!year || !month || !day) return 'Data inválida';
    
    // Cria data em UTC para evitar problemas de fuso (-3h) mudando o dia
    return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

// --- Props do Componente ---
interface OrcamentoImpressaoProps {
  data: EventoFormData;
  cliente: ClienteInterface | undefined;
  usuario: UsuarioInterface | undefined;
  tipoEvento: TipoEventoInterface | undefined;
  onClose: () => void;
}

const OrcamentoImpressao = ({ 
  data, 
  cliente, 
  usuario, 
  tipoEvento, 
  onClose 
}: OrcamentoImpressaoProps) => {
  
  // --- Lógica de Impressão ---
  const handlePrint = () => {
    const printableArea = document.getElementById('printable-budget');
    if (!printableArea) {
      console.error('Erro: Div com id "printable-budget" não encontrada.');
      return;
    }
    const printableContent = printableArea.outerHTML;
    
    // Clona os estilos da página atual para garantir que o PDF fique igual
    const styles = Array.from(document.head.querySelectorAll('link[rel="stylesheet"], style'))
                        .map(el => el.outerHTML)
                        .join('\n');
    
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.top = '-9999px';
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    
    doc.open();
    doc.write(`
      <html>
        <head>
          <title>Imprimir Orçamento</title>
          ${styles}
          <style>
            @page {
              size: A4;
              margin: 0 !important;
            }
            html, body {
              margin: 0;
              padding: 0;
              height: 100%;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            }
            #printable-budget {
              width: 100% !important;
              max-width: 100% !important;
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
              box-sizing: border-box; 
              min-height: 100%;
            }
            .printable-content-grow {
              flex-grow: 1;
            }
            /* Garante que quebras de linha funcionem na impressão */
            .whitespace-pre-line {
              white-space: pre-line !important;
            }
          </style>
        </head>
        <body>
          ${printableContent}
        </body>
      </html>
    `);
    doc.close();

    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.error('Erro ao tentar imprimir:', e);
      } finally {
        // Remove o iframe após a impressão (com delay para garantir que o dialog abra)
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 500); 
      }
    };
  };
  // --- Fim da Lógica de Impressão ---

  const totalItens = data.itens?.reduce((acc, item) => {
    return acc + (item.quantidade || 0) * (item.valor_unitario || 0);
  }, 0);

  const valorTotalOrcamento = data.valor ?? totalItens;

  return (
    <>
      <style>
        {`
          .modal-scroll-overlay::-webkit-scrollbar {
            display: none;
          }
          .modal-scroll-overlay {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}
      </style>

      {/* Overlay */}
      <div className="fixed inset-0 bg-black/70 z-50 flex justify-center items-start p-4 sm:p-8 overflow-y-auto modal-scroll-overlay">
        
        {/* Botões de Ação Fixos */}
        <div className="fixed top-4 right-4 flex flex-col sm:flex-row gap-2 z-50">
          <Button
            onClick={handlePrint}
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90 shadow-lg"
          >
            <PrinterIcon className="w-4 h-4 mr-2" />
            Confirmar Impressão
          </Button>
          <Button variant="outline" onClick={onClose} className="bg-white shadow-lg">
            <XIcon className="w-4 h-4 mr-2" />
            Fechar Visualização
          </Button>
        </div>

        {/* Área de Impressão (Papel A4 Virtual) */}
        <div 
          id="printable-budget"
          className="printable-area bg-white rounded-lg shadow-xl my-16 p-10 sm:p-14 w-[794px] min-h-[1123px] flex flex-col"
        >
          
          <div className="flex-grow printable-content-grow">

            {/* Cabeçalho */}
            <header className="flex justify-between items-start pb-6">
              <div>
                <img src={logoOppus} alt="Logo Oppus" className="w-40" />
                <div className="mt-1 text-xs text-gray-600">
                  <p>Oppus Eventos e Marketing Promocional</p>
                  <p>Priscila Candida do Nascimento Batista</p>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-[#e30613] text-white font-bold text-3xl px-6 py-2 shadow-sm">
                  ORÇAMENTO
                </div>
                <p className="text-sm text-gray-700 font-medium mt-2">
                  Nº DO ORÇAMENTO: {data.codigo || 'N/A'}
                </p>
              </div>
            </header>

            {/* Dados do Cliente */}
            <section className="mt-10">
              <h3 className="text-lg font-bold text-gray-800 bg-gray-200 px-4 py-2 w-full border-l-4 border-[#e30613]">
                INFORMAÇÕES DO CLIENTE
              </h3>
              <div className="mt-4 px-4 grid grid-cols-[140px_1fr] gap-y-1 text-sm">
                
                <span className="font-bold text-gray-800">CLIENTE:</span>
                <span className="text-gray-700">{cliente?.nome_fantasia || 'N/A'}</span>

                <span className="font-bold text-gray-800">CNPJ:</span>
                <span className="text-gray-700">{cliente?.cnpj || 'N/A'}</span>

                <span className="font-bold text-gray-800">ENDEREÇO:</span>
                <span className="text-gray-700">
                  {`${cliente?.endereco?.logradouro || ''}, ${cliente?.endereco?.bairro || ''} ${cliente?.endereco?.cidade || ''}-${cliente?.endereco?.estado || ''}`}
                </span>

                <span className="font-bold text-gray-800">TELEFONE:</span>
                <span className="text-gray-700">{cliente?.telefone_empresa || 'N/A'}</span>

                <span className="font-bold text-gray-800">RESPONSÁVEL:</span>
                <span className="text-gray-700">{usuario?.nome || 'N/A'}</span>

                <span className="font-bold text-gray-800">TIPO DE EVENTO:</span>
                <span className="text-gray-700">{tipoEvento?.nome || 'N/A'}</span>
              </div>
            </section>

            {/* Tabela de Itens */}
            <section className="mt-10">
              <h3 className="text-lg font-bold text-gray-800 bg-gray-200 px-4 py-2 w-full border-l-4 border-[#e30613]">
                SERVIÇOS INCLUÍDOS
              </h3>
              <table className="w-full text-left mt-4 border-collapse">
                <thead className="bg-gray-100 border-b-2 border-gray-300">
                  <tr>
                    <th className="p-2 text-xs font-bold text-gray-600 w-24 align-top">DATA</th>
                    <th className="p-2 text-xs font-bold text-gray-600 align-top">DESCRIÇÃO</th>
                    {/* Alterado de UN. para DETALHES */}
                    <th className="p-2 text-xs font-bold text-gray-600 text-right align-top w-32">DETALHES</th>
                    <th className="p-2 text-xs font-bold text-gray-600 text-right align-top w-16">QTD.</th>
                    <th className="p-2 text-xs font-bold text-gray-600 text-right align-top w-24">VLR. UNIT.</th>
                    <th className="p-2 text-xs font-bold text-gray-600 text-right align-top w-24">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.itens && data.itens.length > 0 ? (
                    data.itens?.map((item, index) => (
                      <tr key={index} className="break-inside-avoid">
                        {/* Data */}
                        <td className="p-2 text-sm text-gray-800 align-top">
                            {item.data ? formatDate(item.data) : '-'}
                        </td>
                        
                        {/* Descrição com suporte a quebra de linha */}
                        <td className="p-2 text-sm text-gray-800 align-top whitespace-pre-line">
                            {item.descricao}
                        </td>
                        
                        {/* Detalhes com suporte a quebra de linha */}
                        <td className="p-2 text-xs text-gray-600 text-right align-top whitespace-pre-line">
                            {item.tipo_unidade}
                        </td>
                        
                        <td className="p-2 text-sm text-gray-600 text-right align-top">
                            {item.quantidade}
                        </td>
                        
                        <td className="p-2 text-sm text-gray-600 text-right align-top">
                            {formatCurrency(item.valor_unitario)}
                        </td>
                        
                        <td className="p-2 text-sm text-gray-800 font-medium text-right align-top">
                          {formatCurrency((item.quantidade || 0) * (item.valor_unitario || 0))}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-sm text-gray-500 italic">
                        Nenhum item incluído neste orçamento.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          
          </div> 

          {/* Rodapé do Orçamento */}
          <footer className="flex justify-between items-end mt-16 pt-8 border-t-2 border-gray-300">
            <div>
              <p className="text-xs font-bold text-gray-500 mb-1">DATA DE EMISSÃO</p>
              <p className="text-sm text-gray-800">{formatDate(data.data)}</p>
              <div className="mt-4 text-[10px] text-gray-400">
                <p>Documento gerado eletronicamente.</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-medium text-gray-800 mb-1">TOTAL GERAL:</p>
              <p className="text-4xl font-bold text-[#e30613]">
                {formatCurrency(valorTotalOrcamento)}
              </p>
            </div>
          </footer>
          
        </div>
      </div>
    </>
  );
};

export default OrcamentoImpressao;