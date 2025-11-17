// components/RelatorioEventoModal/index.tsx (REFATORADO)

import { useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"; // <-- Import do Card
import { type EventoInterface, type EventoPromotoraDetalheInterface } from '@/types/Evento/EventoInterface';

// --- Ícones (Moderno e Intuitivo) ---
import {
  DollarSign,
  CalendarDays,
  FileText,
  Users,
  Truck,
  TrendingUp,
  TrendingDown,
  ArrowUp,
} from 'lucide-react';

// --- Funções Auxiliares (Sem alteração) ---
const formatCurrency = (value: number | string | null | undefined) => {
  const num = parseFloat(String(value).replace(',', '.') || '0');
  if (isNaN(num)) {
    return "R$ 0,00";
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num);
};

const formatDate = (dateStr: string | null | undefined) => {
  if (!dateStr) return 'N/A';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch (e) {
    return 'Data inválida';
  }
};

// --- Função de Cálculo Principal (Sem alteração) ---
const calcularPagamentoPromotora = (detalhe: EventoPromotoraDetalheInterface): number => {
  let total = 0;
  detalhe.diarias?.forEach(diaria => {
    total += parseFloat(diaria.cache_dia as any || '0');
    diaria.ajustes?.forEach(ajuste => {
      const valorAjuste = parseFloat(ajuste.valor as any || '0');
      if (ajuste.tipo === 'gasto_extra') {
        total += valorAjuste;
      } else if (ajuste.tipo === 'desconto') {
        total -= valorAjuste;
      }
    });
  });
  return total;
};

// --- Interface de Props (Sem alteração) ---
interface RelatorioEventoModalProps {
  evento: EventoInterface;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// --- Componente com o NOVO DESIGN ---
export const RelatorioEventoModal = ({ evento, open, onOpenChange }: RelatorioEventoModalProps) => {

  // Lógica de cálculo (useMemo) - Sem alterações
  const {
    totalPagoFornecedores,
    totalPagoPromotoras,
    lucroEvento,
    porcentagemLucro,
    dadosPromotoras
  } = useMemo(() => {
    const fornecedoresTotal = evento.detalhesFornecedores?.reduce((acc, detalhe) => {
      return acc + parseFloat(detalhe.valor as any || '0');
    }, 0) || 0;

    const promotorasCalculado = evento.detalhesPromotoras?.map(detalhe => {
      const valorAPagar = calcularPagamentoPromotora(detalhe);
      return {
        id: detalhe.promotora.id,
        nome: detalhe.promotora.nome,
        tipoChavePix: detalhe.promotora.tipo_chave_pix,
        chavePix: detalhe.promotora.chave_pix,
        valorAPagar: valorAPagar,
      };
    }) || [];

    const promotorasTotal = promotorasCalculado.reduce((acc, p) => acc + p.valorAPagar, 0);
    const valorRecebido = parseFloat(evento.valor_recebido as any || '0');
    const lucro = valorRecebido - fornecedoresTotal - promotorasTotal;

    const porcentagemLucro = valorRecebido > 0 ? (lucro / valorRecebido) * 100 : 0;

    return {
      totalPagoFornecedores: fornecedoresTotal,
      totalPagoPromotoras: promotorasTotal,
      lucroEvento: lucro,
      porcentagemLucro,
      dadosPromotoras: promotorasCalculado,
    };
  }, [evento]);


  // --- Renderização do JSX (O NOVO LAYOUT) ---
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6 bg-gray-50 [&::-webkit-scrollbar]:hidden scrollbar-hide">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-2xl font-bold text-gray-800 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-[#e30613]" />
            Relatório Financeiro
          </DialogTitle>
          <DialogDescription>
            Resumo do evento {evento.codigo || `${evento.id}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">

          {/* Card 1: Resumo Financeiro (O mais importante) */}
          <Card className="shadow-md border-l-4 border-[#e30613]">
            <CardHeader>
              <CardTitle className="text-xl flex items-center text-gray-700">
                <DollarSign className="w-5 h-5 mr-2" />
                Resumo Financeiro
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Recebidos */}
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div className="flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                  <span className="text-sm font-medium text-gray-700">Valor Recebido</span>
                </div>
                <span className="text-lg font-bold text-green-700">
                  {formatCurrency(evento.valor_recebido)}
                </span>
              </div>

              {/* Custos */}
              <div className="space-y-2 p-3 bg-red-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <TrendingDown className="w-5 h-5 mr-2 text-red-600" />
                    <span className="text-sm font-medium text-gray-700">Custos (Fornecedores)</span>
                  </div>
                  <span className="text-md font-medium text-red-700">
                    ({formatCurrency(totalPagoFornecedores)})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <TrendingDown className="w-5 h-5 mr-2 text-red-600" />
                    <span className="text-sm font-medium text-gray-700">Custos (Promotoras)</span>
                  </div>
                  <span className="text-md font-medium text-red-700">
                    ({formatCurrency(totalPagoPromotoras)})
                  </span>
                </div>
              </div>

              {/* Lucro */}
              <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg mt-4">
                <div>
                  <span className="text-lg font-bold text-gray-800">Lucro do Evento</span>
                </div>

                <div className="flex items-center gap-2 text-green-500">
                  <ArrowUp size={26} strokeWidth={5} />

                  <span className="text-2xl font-extrabold">
                    {formatCurrency(lucroEvento)}
                  </span>

                  <span className="text-ml font-semibold opacity-80">
                    ({porcentagemLucro.toFixed(1)}%)
                  </span>
                </div>

              </div>

            </CardContent>
          </Card>

          {/* Card 2: Dados Gerais (Grid simples) */}
          <Card className="shadow-sm border border-gray-300">
            <CardHeader>
              <CardTitle className="text-xl flex items-center text-gray-700">
                <CalendarDays className="w-5 h-5 mr-2" />
                Informações do Evento
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 text-sm">
              <div>
                <div className="text-gray-500 font-medium">Valor (Contrato)</div>
                <div className="text-gray-800 font-semibold">{formatCurrency(evento.valor)}</div>
              </div>
              <div>
                <div className="text-gray-500 font-medium">Prev. Recebimento</div>
                <div className="text-gray-800 font-semibold">{formatDate(evento.previsao_recebimento)}</div>
              </div>
              <div className="col-span-1"></div>
              <div>
                <div className="text-gray-500 font-medium">Data Início</div>
                <div className="text-gray-800 font-semibold">{formatDate(evento.data_inicio)}</div>
              </div>
              <div>
                <div className="text-gray-500 font-medium">Data Fim</div>
                <div className="text-gray-800 font-semibold">{formatDate(evento.data_fim)}</div>
              </div>
              <div>
                <div className="text-gray-500 font-medium">Usuário Responsável</div>
                <div className="text-gray-800 font-semibold">{evento.usuario?.nome}</div>
              </div>
            </CardContent>
          </Card>

          {/* Grid de 2 colunas para Fornecedores e Promotoras */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Card 3: Fornecedores (Tabela) */}
            <Card className="shadow-sm border border-gray-300">
              <CardHeader>
                <CardTitle className="text-xl flex items-center text-gray-700">
                  <Truck className="w-5 h-5 mr-2" />
                  Fornecedores
                </CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-2 px-4 text-left font-semibold text-gray-600">Nome</th>
                      <th className="py-2 px-4 text-right font-semibold text-gray-600">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {evento.detalhesFornecedores?.map(detalhe => (
                      <tr key={detalhe.id} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="py-3 px-4">{detalhe.fornecedor.nome}</td>
                        <td className="py-3 px-4 text-right font-medium">{formatCurrency(detalhe.valor)}</td>
                      </tr>
                    ))}
                    {(!evento.detalhesFornecedores || evento.detalhesFornecedores.length === 0) && (
                      <tr><td colSpan={2} className="py-4 px-6 text-center text-gray-500">Nenhum fornecedor.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {/* Card 4: Promotoras (Tabela) */}
            <Card className="shadow-sm border border-gray-300">
              <CardHeader>
                <CardTitle className="text-xl flex items-center text-gray-700">
                  <Users className="w-5 h-5 mr-2" />
                  Promotoras
                </CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-2 px-4 text-left font-semibold text-gray-600">Nome</th>
                      <th className="py-2 px-4 text-left font-semibold text-gray-600">PIX</th>
                      <th className="py-2 px-4 text-right font-semibold text-gray-600">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dadosPromotoras.map(p => (
                      <tr key={p.id} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="py-3 px-4">{p.nome}</td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-700">{p.tipoChavePix || 'N/A'}</div>
                          <div className="text-gray-500">{p.chavePix || 'N/A'}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold">{formatCurrency(p.valorAPagar)}</td>
                      </tr>
                    ))}
                    {dadosPromotoras.length === 0 && (
                      <tr><td colSpan={3} className="py-4 px-6 text-center text-gray-500">Nenhuma promotora.</td></tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};