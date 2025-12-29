import { useEffect, useRef } from 'react';
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type ClienteInterface } from '@/types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface'; // 1. Importar Interface
import { Loader2 } from 'lucide-react';
import html2pdf from 'html2pdf.js';

import logoOppus from '../../../../assets/oppus.png';

// --- Funções Auxiliares de Formatação ---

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
    const datePart = dateString.includes('T') ? dateString.split('T')[0] : dateString;
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return 'Data inválida';
    return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

const formatDocumento = (val: string | undefined) => {
  if (!val) return 'N/A';
  const v = val.replace(/\D/g, '');
  if (v.length > 11) {
    return v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  } else {
    return v.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
};

const formatTelefone = (val: string | undefined) => {
  if (!val) return 'N/A';
  const v = val.replace(/\D/g, '');
  if (v.length === 11) return v.replace(/^(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (v.length === 10) return v.replace(/^(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return val;
};

// --- Props do Componente ---

interface OrcamentoImpressaoProps {
  data: EventoFormData;
  cliente: ClienteInterface | undefined;
  usuario: UsuarioInterface | undefined;
  tipoEvento: TipoEventoInterface | undefined;
  allUniformes: UniformeInterface[]; // 2. Adicionar allUniformes às Props
  onClose: () => void;
}

const OrcamentoImpressao = ({ 
  data, 
  cliente, 
  usuario, 
  tipoEvento, 
  allUniformes, // Destruturar prop
  onClose 
}: OrcamentoImpressaoProps) => {
  
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const generatePDF = async () => {
      if (!contentRef.current) return;

      const element = contentRef.current;
      
      const opt = {
        margin:       [0, 0, 0, 0] as [number, number, number, number], 
        filename:     `Orcamento_${cliente?.nome_fantasia}.pdf`,
        image:        { type: 'jpeg' as const, quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
      };

      try {
        await html2pdf().set(opt).from(element).save();
      } catch (err) {
        console.error("Erro ao gerar PDF", err);
      } finally {
        setTimeout(() => onClose(), 100); 
      }
    };

    const timer = setTimeout(() => {
        generatePDF();
    }, 800);

    return () => clearTimeout(timer);
  }, [data.codigo, onClose]);

  const totalItens = data.itens?.reduce((acc, item) => {
    return acc + (item.quantidade || 0) * (item.valor_unitario || 0);
  }, 0);

  const valorTotalOrcamento = data.valor ?? totalItens;

  const styles = {
    bgWhite: { backgroundColor: '#ffffff' },
    bgGrayLight: { backgroundColor: '#f3f4f6' },
    textDark: { color: '#1f2937' },
    textMedium: { color: '#4b5563' },
    textGrayLight: { color: '#9ca3af' },
    border: { borderColor: '#d1d5db' },
    brandRed: { 
        backgroundColor: '#e30613', 
        color: '#ffffff',
        display: 'inline-block',
        textAlign: 'center' as const,
        whiteSpace: 'nowrap' as const,
        lineHeight: '1.2'
    },
    textRed: { color: '#e30613' },
    lineHeightRelaxed: { lineHeight: '1.5' }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white/95 backdrop-blur-sm">
      
      <div className="text-center mb-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#e30613] mx-auto mb-2" />
        <p className="text-gray-600 font-medium">Preparando arquivo PDF...</p>
      </div>

      <div className="overflow-hidden h-0 w-0 opacity-0 pointer-events-none">
          <div 
            ref={contentRef}
            id="printable-budget"
            className="w-[794px] min-h-[1120px] flex flex-col p-10 sm:p-14 relative"
            style={styles.bgWhite} 
          >
            
            <div className="flex-grow">
              <header className="flex justify-between items-start pb-6">
                <div>
                  <img src={logoOppus} alt="Logo Oppus" className="w-40" />
                  <div className="mt-1 text-xs" style={styles.textMedium}>
                    <p>Oppus Eventos e Marketing Promocional</p>
                    <p>Priscila Candida do Nascimento Batista</p>
                  </div>
                </div>
                
                <div className="text-right">
                  <div 
                    className="font-bold text-3xl px-10 py-3 shadow-sm rounded-sm" 
                    style={styles.brandRed}
                  >
                    ORÇAMENTO
                  </div>
                  
                  <p className="text-sm font-medium mt-3" style={styles.textMedium}>
                    Nº DO ORÇAMENTO: {data.codigo}
                  </p>
                </div>
              </header>

              <section className="mt-8">
                <h3 className="text-lg font-bold px-4 py-2 w-full border-l-4 border-[#e30613]" 
                    style={{ ...styles.bgGrayLight, ...styles.textDark }}>
                  INFORMAÇÕES DO CLIENTE
                </h3>
                <div className="mt-4 px-4 grid grid-cols-[140px_1fr] gap-y-1 text-sm">
                  <span className="font-bold" style={styles.textDark}>CLIENTE:</span>
                  <span style={styles.textMedium}>{cliente?.nome_fantasia}</span>

                  <span className="font-bold" style={styles.textDark}>CNPJ/CPF:</span>
                  <span style={styles.textMedium}>{formatDocumento(cliente?.cnpj)}</span>

                  <span className="font-bold" style={styles.textDark}>ENDEREÇO:</span>
                  <span style={styles.textMedium}>
                    {`${cliente?.endereco?.logradouro || ''}, ${cliente?.endereco?.bairro || ''} ${cliente?.endereco?.cidade || ''}-${cliente?.endereco?.estado || ''}`}
                  </span>

                  <span className="font-bold" style={styles.textDark}>TELEFONE:</span>
                  <span style={styles.textMedium}>{formatTelefone(cliente?.telefone_empresa)}</span>

                  <span className="font-bold" style={styles.textDark}>RESPONSÁVEL:</span>
                  <span style={styles.textMedium}>{usuario?.nome}</span>

                  <span className="font-bold" style={styles.textDark}>TIPO DE EVENTO:</span>
                  <span style={styles.textMedium}>{tipoEvento?.nome}</span>
                </div>
              </section>

              <section className="mt-8">
                <h3 className="text-lg font-bold px-4 py-2 w-full border-l-4 border-[#e30613]"
                    style={{ ...styles.bgGrayLight, ...styles.textDark }}>
                  SERVIÇOS INCLUÍDOS
                </h3>
                
                <table className="w-full text-left mt-4 border-collapse">
                  <thead className="border-b-2" style={{ ...styles.bgGrayLight, ...styles.border }}>
                    <tr>
                      <th className="p-2 text-xs font-bold w-24 align-top" style={styles.textMedium}>DATA</th>
                      <th className="p-2 text-xs font-bold align-top" style={styles.textMedium}>DESCRIÇÃO</th>
                      <th className="p-2 text-xs font-bold text-right align-top w-32" style={styles.textMedium}>DETALHES</th>
                      <th className="p-2 text-xs font-bold text-right align-top w-16" style={styles.textMedium}>QTD.</th>
                      <th className="p-2 text-xs font-bold text-right align-top w-24" style={styles.textMedium}>VLR. UNIT.</th>
                      <th className="p-2 text-xs font-bold text-right align-top w-24" style={styles.textMedium}>TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.itens && data.itens.length > 0 ? (
                      data.itens?.map((item, index) => {
                        // 3. Buscar o nome do uniforme vinculado ao item
                        const uniforme = allUniformes.find(u => u.id === item.uniforme_id);

                        return (
                          <tr key={index}>
                            <td className="p-2 text-sm align-top" style={styles.textDark}>
                                {item.data ? formatDate(item.data) : '-'}
                            </td>
                            
                            <td className="p-2 text-sm align-top whitespace-pre-line" 
                                style={{...styles.textDark, ...styles.lineHeightRelaxed}}>
                                <div className="font-bold">{item.descricao}</div>
                                
                                {/* 4. Exibir o uniforme logo abaixo da descrição do item */}
                                {uniforme && (
                                  <div className="text-[10px] mt-1 italic font-medium" style={styles.textRed}>
                                    Uniforme: {uniforme.nome}
                                  </div>
                                )}
                            </td>
                            
                            <td className="p-2 text-xs text-right align-top whitespace-pre-line" 
                                style={{...styles.textMedium, ...styles.lineHeightRelaxed}}>
                                {item.tipo_unidade}
                            </td>
                            
                            <td className="p-2 text-sm text-right align-top" style={styles.textMedium}>
                                {item.quantidade}
                            </td>
                            <td className="p-2 text-sm text-right align-top" style={styles.textMedium}>
                                {formatCurrency(item.valor_unitario)}
                            </td>
                            <td className="p-2 text-sm font-medium text-right align-top" style={styles.textDark}>
                              {formatCurrency((item.quantidade || 0) * (item.valor_unitario || 0))}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-sm italic" style={styles.textGrayLight}>
                          Nenhum item incluído.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </section>
            </div> 

            <footer className="flex justify-between items-end mt-12 pt-6 border-t-2" style={styles.border}>
              <div>
                <p className="text-xs font-bold mb-1" style={styles.textGrayLight}>DATA DE EMISSÃO</p>
                <p className="text-sm" style={styles.textDark}>{formatDate(data.data)}</p>
                <div className="mt-4 text-[10px]" style={styles.textGrayLight}>
                  <p>Documento gerado eletronicamente.</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-medium mb-1" style={styles.textDark}>TOTAL GERAL:</p>
                <p className="text-4xl font-bold" style={styles.textRed}>
                  {formatCurrency(valorTotalOrcamento)}
                </p>
              </div>
            </footer>
          </div>
      </div>
    </div>
  );
};

export default OrcamentoImpressao;