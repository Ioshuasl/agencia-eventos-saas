import { useMemo, useState } from 'react';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet, 
  TrendingUp, 
  TrendingDown,
  Receipt
} from 'lucide-react';
import { toast } from 'react-toastify';

import { type LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';
import { cn } from "@/lib/utils";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import LancamentosList from '@/pages/Admin/Financeiro/components/LancamentosList';
import LancamentosFormModal from '@/pages/Admin/Financeiro/components/LancamentosFormModal'; 

// Interface corrigida para aceitar null (vinda do banco)
interface EntidadeSimples { 
  id: number; 
  nome?: string | null; 
  nome_fantasia?: string | null; 
  razao_social?: string | null; 
}

interface FinanceiroTabProps {
  lancamentos?: LancamentoFinanceiroInterface[];
  clientes?: EntidadeSimples[];
  promotoras?: EntidadeSimples[];
  fornecedores?: EntidadeSimples[];
  eventoAtual?: { id: number; codigo: string }; 
  onRefresh?: () => void; 
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const FinanceiroTab = ({ 
  lancamentos = [],
  clientes = [],
  promotoras = [],
  fornecedores = [],
  eventoAtual,
  onRefresh
}: FinanceiroTabProps) => {

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lancamentoSelecionado, setLancamentoSelecionado] = useState<LancamentoFinanceiroInterface | null>(null);

  // --- Lógica de Negócio (Totais) ---
  const resumo = useMemo(() => {
    let totalReceber = 0;
    let totalPagar = 0;
    let totalRecebido = 0;
    let totalPago = 0;

    lancamentos.forEach(l => {
      const valor = Number(l.valor);
      const isConcluido = l.status === LancamentoStatusEnum.Pago || l.status === LancamentoStatusEnum.Recebido;

      if (l.tipo === LancamentoTipoEnum.Receber) {
        totalReceber += valor;
        if (isConcluido) totalRecebido += valor;
      } else {
        totalPagar += valor;
        if (isConcluido) totalPago += valor;
      }
    });

    const percentRecebido = totalReceber > 0 ? (totalRecebido / totalReceber) * 100 : 0;
    const percentPago = totalPagar > 0 ? (totalPago / totalPagar) * 100 : 0;
    
    const saldoBrutoPrevisto = totalReceber - totalPagar;
    const impostoEstimado = saldoBrutoPrevisto > 0 ? saldoBrutoPrevisto * 0.15 : 0;
    const saldoLiquidoPrevisto = saldoBrutoPrevisto - impostoEstimado;
    
    const saldoRealizadoBruto = totalRecebido - totalPago;
    const saldoRealizadoLiquido = saldoRealizadoBruto - (saldoRealizadoBruto > 0 ? saldoRealizadoBruto * 0.15 : 0);

    return {
      totalReceber, totalPagar, totalRecebido, totalPago,
      percentRecebido, percentPago,
      saldoBrutoPrevisto, impostoEstimado, saldoLiquidoPrevisto, saldoRealizadoLiquido
    };
  }, [lancamentos]);

  // --- Preparação das Listas para o Modal ---
  const clientesList = useMemo(() => clientes.map(c => ({ 
    id: c.id, 
    nome: c.nome_fantasia || c.razao_social || c.nome || 'Cliente' 
  })), [clientes]);

  const promotorasList = useMemo(() => promotoras.map(p => ({ 
    id: p.id, 
    nome: p.nome || 'Promotora' 
  })), [promotoras]);

  const fornecedoresList = useMemo(() => fornecedores.map(f => ({ 
    id: f.id, 
    nome: f.nome || 'Fornecedor' 
  })), [fornecedores]);
  
  const eventosList = useMemo(() => eventoAtual ? [{ id: eventoAtual.id, nome: eventoAtual.codigo }] : [], [eventoAtual]);

  // --- Handlers ---

  const handleEdit = (id: number) => {
    const item = lancamentos.find(l => l.id === id);
    if (item) {
      setLancamentoSelecionado(item);
      setIsModalOpen(true);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setLancamentoSelecionado(null);
  };

  const handleModalSuccess = () => {
    if (onRefresh) onRefresh();
  };

  // CORREÇÃO DOS ALERTAS:
  // Adicionamos o prefixo '_' para indicar ao TypeScript que sabemos que o argumento existe,
  // mas optamos por não usá-lo nesta implementação (apenas exibimos o toast).
  const handleDelete = (_id: number) => {
    toast.warning("A exclusão deve ser feita no módulo Financeiro principal por segurança.");
  };

  const handleUpdateStatus = (_id: number, _status: LancamentoStatusEnum) => {
    toast.info("Alteração rápida de status disponível em breve.");
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 mt-4">
      
      {/* --- DASHBOARD CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* ENTRADAS */}
        <Card className="shadow-sm hover:shadow-md transition-shadow border-gray-100 group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 group-hover:text-emerald-600 transition-colors">Entradas (Bruto)</CardTitle>
            <div className="h-8 w-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform"><ArrowUpRight className="h-4 w-4" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{formatCurrency(resumo.totalReceber)}</div>
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Recebido: {formatCurrency(resumo.totalRecebido)}</span>
                <span className={cn(resumo.percentRecebido === 100 ? "text-emerald-600 font-bold" : "")}>{resumo.percentRecebido.toFixed(0)}%</span>
              </div>
              <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000 ease-out" style={{ width: `${resumo.percentRecebido}%` }} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SAÍDAS */}
        <Card className="shadow-sm hover:shadow-md transition-shadow border-gray-100 group">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 group-hover:text-rose-600 transition-colors">Saídas Totais</CardTitle>
            <div className="h-8 w-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 group-hover:scale-110 transition-transform"><ArrowDownRight className="h-4 w-4" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{formatCurrency(resumo.totalPagar)}</div>
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Pago: {formatCurrency(resumo.totalPago)}</span>
                <span className={cn(resumo.percentPago === 100 ? "text-rose-600 font-bold" : "")}>{resumo.percentPago.toFixed(0)}%</span>
              </div>
              <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-rose-500 rounded-full transition-all duration-1000 ease-out" style={{ width: `${resumo.percentPago}%` }} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* RESULTADO LÍQUIDO */}
        <Card className={cn("shadow-sm hover:shadow-md transition-shadow border-gray-100 group relative overflow-hidden", resumo.saldoLiquidoPrevisto >= 0 ? "border-b-4 border-b-blue-500" : "border-b-4 border-b-orange-500")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Resultado Líquido (Previsto)</CardTitle>
            <div className={cn("h-8 w-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-110", resumo.saldoLiquidoPrevisto >= 0 ? "bg-blue-50 text-blue-600" : "bg-orange-50 text-orange-600")}><Wallet className="h-4 w-4" /></div>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold", resumo.saldoLiquidoPrevisto >= 0 ? "text-blue-700" : "text-orange-600")}>{formatCurrency(resumo.saldoLiquidoPrevisto)}</div>
            <div className="mt-3 bg-gray-50 rounded-md p-2 space-y-1">
              <div className="flex justify-between text-xs text-gray-500"><span>Lucro Bruto:</span><span className="font-medium">{formatCurrency(resumo.saldoBrutoPrevisto)}</span></div>
              {resumo.impostoEstimado > 0 && (
                 <div className="flex justify-between text-xs text-red-500/80"><span className="flex items-center gap-1"><Receipt size={10}/> Impostos (15%):</span><span>- {formatCurrency(resumo.impostoEstimado)}</span></div>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-gray-400 justify-end">
              {resumo.saldoLiquidoPrevisto >= 0 ? <TrendingUp className="h-3 w-3 text-emerald-500" /> : <TrendingDown className="h-3 w-3 text-orange-500" />}
              <span className="opacity-70">Realizado Liq: {formatCurrency(resumo.saldoRealizadoLiquido)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* --- TABELA DE LANÇAMENTOS --- */}
      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Extrato Financeiro do Evento</h3>
            <p className="text-xs text-gray-500">Clique em um item para editar ou ver detalhes.</p>
          </div>
          <div className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium border border-gray-200">{lancamentos.length} Itens</div>
        </div>
        
        <div className="p-0">
          <LancamentosList 
            lancamentos={lancamentos}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onUpdateStatus={handleUpdateStatus}
          />
        </div>
      </section>

      {/* --- MODAL DE EDIÇÃO --- */}
      {isModalOpen && (
        <LancamentosFormModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
          lancamentoToEdit={lancamentoSelecionado}
          clientesList={clientesList}
          promotorasList={promotorasList}
          fornecedoresList={fornecedoresList}
          eventosList={eventosList}
        />
      )}
    </div>
  );
};

export default FinanceiroTab;