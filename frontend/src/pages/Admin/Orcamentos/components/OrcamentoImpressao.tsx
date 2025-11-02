// Localização: src/pages/Admin/Eventos/components/EventoForm/OrcamentoImpressao.tsx
// (REFATORADO)

import { PrinterIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type ClienteInterface } from '@/types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';

// --- (INÍCIO DA REFATORAÇÃO) ---
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface'; // (Caminho assumido)
// --- (FIM DA REFATORAÇÃO) ---

// --- IMPORTAÇÃO DA LOGO ---
import logoOppus from '../../../../assets/logo-oppus.jpeg';

// --- Funções Helper (Sem alteração) ---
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
    const datePart = dateString.split('T')[0];
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return 'Data inválida';
    return new Date(year, month - 1, day).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

// --- Props do Componente (Refatorado) ---
interface OrcamentoImpressaoProps {
  data: EventoFormData; // (Agora tem 'tipo_evento_id')
  cliente: ClienteInterface | undefined;
  usuario: UsuarioInterface | undefined;
  // --- (INÍCIO DA REFATORAÇÃO) ---
  tipoEvento: TipoEventoInterface | undefined; // <-- ADICIONADO
  // --- (FIM DA REFATORAÇÃO) ---
  onClose: () => void;
}

const OrcamentoImpressao = ({ 
  data, 
  cliente, 
  usuario, 
  // --- (INÍCIO DA REFATORAÇÃO) ---
  tipoEvento, // <-- ADICIONADO
  // --- (FIM DA REFATORAÇÃO) ---
  onClose 
}: OrcamentoImpressaoProps) => {
  
  // --- Lógica de Impressão (Mantida) ---
  const handlePrint = () => {
    const printableArea = document.getElementById('printable-budget');
    if (!printableArea) {
      console.error('Erro: Div com id "printable-budget" não encontrada.');
      return;
    }
    const printableContent = printableArea.outerHTML;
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
      console.error('Não foi possível criar o documento de impressão.');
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
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
          >
            <PrinterIcon className="w-4 h-4 mr-2" />
            Confirmar Impressão
          </Button>
          <Button variant="outline" onClick={onClose} className="bg-white">
            <XIcon className="w-4 h-4 mr-2" />
            Fechar Visualização
          </Button>
        </div>

        {/* Container A4 */}
        <div 
          id="printable-budget"
          className="printable-area bg-white rounded-lg shadow-xl my-16 p-10 sm:p-14 w-[794px] min-h-[1123px] flex flex-col"
        >
          
          <div className="flex-grow printable-content-grow">

            {/* --- Cabeçalho --- */}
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

            {/* --- Informações do Cliente (Refatorado) --- */}
            <section className="mt-10">
              <h3 className="text-lg font-bold text-gray-800 bg-gray-200 px-4 py-2 w-full">
                INFORMAÇÕES DO CLIENTE
              </h3>
              <div className="mt-4 px-4 grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                {/* Coluna da Esquerda (Rótulos) */}
                <div className="flex flex-col gap-1 text-gray-800 font-bold">
                  <p>CLIENTE:</p>
                  <p>CNPJ:</p>
                  <p>ENDEREÇO:</p>
                  <p>TELEFONE:</p>
                  <p>RESPONSÁVEL:</p>
                  {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                  <p>TIPO DE EVENTO:</p> {/* <-- ADICIONADO */}
                  {/* --- (FIM DA REFATORAÇÃO) --- */}
                </div>
                {/* Coluna da Direita (Dados) */}
                <div className="flex flex-col gap-1 text-gray-700">
                  <p>{cliente?.nome_fantasia || 'N/A'}</p>
                  <p>{cliente?.cnpj || 'N/A'}</p>
                  <p>{`${cliente?.endereco?.logradouro || ''}, ${cliente?.endereco?.bairro || ''} ${cliente?.endereco?.cidade || ''}-${cliente?.endereco?.estado || ''}`}</p>
                  <p>{cliente?.telefone_empresa || 'N/A'}</p>
                  <p>{usuario?.nome || 'N/A'}</p>
                  {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                  <p>{tipoEvento?.nome || 'N/A'}</p> {/* <-- ADICIONADO */}
                  {/* --- (FIM DA REFATORAÇÃO) --- */}
                </div>
              </div>
            </section>

            {/* --- Tabela de Itens (Mantida) --- */}
            <section className="mt-10">
              <h3 className="text-lg font-bold text-gray-800 bg-gray-200 px-4 py-2 w-full">
                SERVIÇOS INCLUÍDOS
              </h3>
              <table className="w-full text-left mt-4">
                <thead className="bg-gray-100 border-b-2 border-gray-300">
                  <tr>
                    <th className="p-2 text-sm font-semibold text-gray-700">DESCRIÇÃO</th>
                    <th className="p-2 text-sm font-semibold text-gray-700 text-right">QTD.</th>
                    <th className="p-2 text-sm font-semibold text-gray-700 text-right">UN.</th>
                    <th className="p-2 text-sm font-semibold text-gray-700 text-right">VLR. UNIT.</th>
                    <th className="p-2 text-sm font-semibold text-gray-700 text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.itens && data.itens.length > 0 ? (
                    data.itens?.map((item, index) => (
                      <tr key={index}>
                        <td className="p-2 text-sm text-gray-800">{item.descricao}</td>
                        <td className="p-2 text-sm text-gray-600 text-right">{item.quantidade}</td>
                        <td className="p-2 text-sm text-gray-600 text-right">{item.tipo_unidade}</td>
                        <td className="p-2 text-sm text-gray-600 text-right">{formatCurrency(item.valor_unitario)}</td>
                        <td className="p-2 text-sm text-gray-800 font-medium text-right">
                          {formatCurrency((item.quantidade || 0) * (item.valor_unitario || 0))}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-sm text-gray-500 italic">
                        Nenhum item incluído neste orçamento.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          
          </div> 
          {/* --- FIM DO DIV WRAPPER --- */}


          {/* --- Rodapé (Total e Data) (Mantido) --- */}
          <footer className="flex justify-between items-end mt-16 pt-8 border-t-2 border-gray-300">
            <div>
              <p className="text-sm font-bold text-gray-700">DATA DO LANÇAMENTO</p>
              <p className="text-sm text-gray-800">{formatDate(data.data)}</p>
              <div className="mt-2 text-xs text-gray-600">
                <p>Oppus Eventos e Marketing Promocional</p>
                <p>Priscila Candida do Nascimento Batista</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-medium text-gray-800">TOTAL GERAL:</p>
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