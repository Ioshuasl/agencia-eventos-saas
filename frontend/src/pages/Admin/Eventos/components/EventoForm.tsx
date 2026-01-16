import { useEffect, useState } from 'react';
import { useForm, useFieldArray, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  SaveIcon, 
  ArrowLeftIcon, 
  AlertCircle, 
  Loader2, 
  FileText, 
  Users, 
  Truck, 
  Camera, 
  DollarSign, 
  FileSpreadsheet
} from 'lucide-react';
import { toast } from 'sonner';

import { eventoSchema, type EventoFormData } from '../../../../schemas/EventoSchema';
import { EventoStatusEnum } from '../../../../enum/EventoStatusEnum';
import { AvaliacaoEntidadeEnum } from '@/enum/AvaliacaoEntidadeEnum';

// Interfaces
import { type EventoInterface } from '../../../../types/Evento/EventoInterface';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface';

// Services
import { getClientes } from '../../../../api/Cliente/ClienteService';
import { getUsuarios } from '../../../../api/Usuario/usuarioService';
import { getPromotoras } from '../../../../api/Promotora/promotoraService';
import { getFornecedores } from '../../../../api/Fornecedor/FornecedorService';
import { 
  type EventoApiPayload, 
  type GetEventoByIdResponse,
  aprovarEvento,
  finalizarEvento,
  downloadRelatorioPdf
} from '../../../../api/Evento/eventoService';
import { getTiposEvento } from '@/api/Evento/tipoEventoService';
import { getUniformes } from '@/api/Evento/UniformeService';

// UI Components
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Utils
import {
  parseApiNumberToNull,
  parseApiNumber,
  dateToDateTimeLocalString,
  safeStringToDate,
  dateToYyyyMmDd,
  cn
} from '../../../../lib/utils';

// Sub-components
import ClienteFormModal from '../../Clientes/components/ClienteFormModal';
import FornecedorFormModal from '../../Fornecedores/components/FornecedorFormModal';
import PromotoraFormModal from '../../Promotoras/components/PromotoraFormModal';
import TipoEventoQuickModal from '../../TipoEvento/components/TipoEventoQuickModal';
import { AvaliacaoForm } from '@/pages/Admin/Avaliacao/components/AvaliacaoForm';

// Tabs
import OrcamentoTab from './EventoForm/OrcamentoTab';
import FornecedoresTab from './EventoForm/FornecedoresTab';
import PromotorasTab from './EventoForm/PromotorasTab';
import FotosTab from './EventoForm/FotosTab';
import FinanceiroTab from './EventoForm/FinanceiroTab';
import NotasFiscaisTab from './EventoForm/NotasFiscaisTab';

interface EventoFormProps {
  isEditing: boolean;
  initialData?: GetEventoByIdResponse;
  onSave: (data: EventoApiPayload) => Promise<EventoInterface>;
  onRefresh: (page?: number) => void;
  onCancel?: () => void;
}

export type ModalState<T> = {
  isOpen: boolean;
  data: T | null;
}

// Interface para a Fila de Avaliação (Mesma lógica do index.tsx)
type AvaliacaoQueueItem = {
  id: number;
  tipo: AvaliacaoEntidadeEnum;
  nome: string;
};

const formDefaultValues: EventoFormData = {
  cliente_id: 0,
  usuario_id: null,
  status: EventoStatusEnum.Orcamento,
  data: format(new Date(), 'yyyy-MM-dd'),
  data_inicio: null,
  data_fim: null,
  local_evento: null,
  cidade_evento: null,
  uf_evento: null,
  observacoes: null,
  tipo_evento_id: null,
  manter_valor_manual: false,
  valor: null,
  itens: [],
  promotoras: [],
  fornecedores: [],
  codigo: null,
  previsao_recebimento: null,
  lucro: null,
};

// --- Helpers Visuais ---
const getStatusBadgeVariant = (status: EventoStatusEnum) => {
  switch (status) {
    case EventoStatusEnum.Orcamento: return "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200";
    case EventoStatusEnum.Aprovado: return "bg-green-100 text-green-700 hover:bg-green-200 border-green-200";
    case EventoStatusEnum.Finalizado: return "bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200";
    case EventoStatusEnum.Cancelado: return "bg-red-100 text-red-700 hover:bg-red-200 border-red-200";
    default: return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

const getStatusLabel = (status: EventoStatusEnum) => {
  switch (status) {
    case EventoStatusEnum.Orcamento: return "Orçamento";
    case EventoStatusEnum.Aprovado: return "Aprovado";
    default: return status;
  }
};

const formatTimeForInput = (timeString: string | null | undefined): string => {
  if (!timeString) return '';
  return timeString.substring(0, 5);
};

const formatCurrency = (value: number | null | undefined) => {
  if (value === null || value === undefined) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const tabAnimation = {
  initial: { opacity: 0, y: 5 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -5 },
  transition: { duration: 0.2 }
};

const EventoForm = ({ isEditing, initialData, onSave, onRefresh, onCancel }: EventoFormProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [currentFotoPage, setCurrentFotoPage] = useState(initialData?.fotoPagination?.currentPage || 1);

  // States de Ações (Aprovar, Finalizar, Baixar)
  const [isStatusChanging, setIsStatusChanging] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // --- LÓGICA DE AVALIAÇÃO (Idêntica ao index.tsx) ---
  const [avaliacaoQueue, setAvaliacaoQueue] = useState<AvaliacaoQueueItem[]>([]);
  const [currentAvaliacaoIndex, setCurrentAvaliacaoIndex] = useState(0);
  
  const isAvaliacaoModalOpen = avaliacaoQueue.length > 0;
  const currentAvaliacaoItem = avaliacaoQueue[currentAvaliacaoIndex];

  // States de Dados
  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [allPromotoras, setAllPromotoras] = useState<PromotoraInterface[]>([]);
  const [allFornecedores, setAllFornecedores] = useState<FornecedorInterface[]>([]);
  const [tiposEvento, setTiposEvento] = useState<TipoEventoInterface[]>([]);
  const [allUniformes, setAllUniformes] = useState<UniformeInterface[]>([]);

  // States de Modais Auxiliares
  const [openItemUniformePickers, setOpenItemUniformePickers] = useState<Record<string, boolean>>({});
  const [openPromotoraUniformePickers, setOpenPromotoraUniformePickers] = useState<Record<string, boolean>>({});
  const [clienteComboboxOpen, setClienteComboboxOpen] = useState(false);
  const [usuarioComboboxOpen, setUsuarioComboboxOpen] = useState(false);
  const [tipoEventoComboboxOpen, setTipoEventoComboboxOpen] = useState(false);
  const [openPromotoraPickers, setOpenPromotoraPickers] = useState<Record<string, boolean>>({});
  const [openFornecedorPickers, setOpenFornecedorPickers] = useState<Record<string, boolean>>({});
  
  const [clienteModal, setClienteModal] = useState<ModalState<ClienteInterface>>({ isOpen: false, data: null });
  const [fornecedorModal, setFornecedorModal] = useState<ModalState<FornecedorInterface>>({ isOpen: false, data: null });
  const [promotoraModal, setPromotoraModal] = useState<ModalState<PromotoraInterface>>({ isOpen: false, data: null });
  const [isTipoEventoModalOpen, setIsTipoEventoModalOpen] = useState(false);

  const eventoData = initialData?.evento;
  const fotoPaginationData = initialData?.fotoPagination;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    control,
    watch,
    setValue
  } = useForm<EventoFormData>({
    resolver: zodResolver(eventoSchema) as Resolver<EventoFormData>,
    defaultValues: { ...formDefaultValues }
  });

  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({ control, name: "itens" });
  const { fields: promotoraFields, append: appendPromotora, remove: removePromotora } = useFieldArray({ control, name: "promotoras" });
  const { fields: fornecedorFields, append: appendFornecedor, remove: removeFornecedor } = useFieldArray({ control, name: "fornecedores" });

  const currentStatus = watch("status");
  const showManagementTabs = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const showValoresSection = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const watchedClienteId = watch('cliente_id');
  const isFinalizadoLocked = currentStatus === EventoStatusEnum.Finalizado;

  const nomeClienteAtual = clientes.find(c => c.id === watchedClienteId)?.nome_fantasia;

  // Carregamento Inicial de Dados Auxiliares
  useEffect(() => {
    Promise.all([
      getClientes({ limit: 1000 }),
      getUsuarios(),
      getPromotoras({ limit: 1000 }),
      getFornecedores({ limit: 1000 }),
      getTiposEvento(),
      getUniformes({ limit: 1000 })
    ]).then(([resClientes, resUsuarios, resPromotoras, resFornecedores, resTipos, resUniformes]) => {
      setClientes(resClientes.data);
      setUsuarios(resUsuarios);
      setAllPromotoras(resPromotoras.data);
      setAllFornecedores(resFornecedores.data);
      setTiposEvento(resTipos);
      setAllUniformes(resUniformes.data);
    });
  }, []);

  // Preenchimento do Formulário ao Editar
  useEffect(() => {
    setCurrentFotoPage(initialData?.fotoPagination?.currentPage || 1);

    if (isEditing && eventoData) {
      const formData = {
        ...eventoData,
        manter_valor_manual: eventoData.manter_valor_manual ?? false,
        valor: parseApiNumber(eventoData.valor, undefined),
        lucro: parseApiNumberToNull(eventoData.lucro),
        data: dateToYyyyMmDd(safeStringToDate(eventoData.data)) || format(new Date(), 'yyyy-MM-dd'),
        
        usuario_id: eventoData.usuario_id || null,
        tipo_evento_id: eventoData.tipo_evento_id || null,
        data_inicio: eventoData.data_inicio ? eventoData.data_inicio.substring(0, 10) : null,
        data_fim: eventoData.data_fim ? eventoData.data_fim.substring(0, 10) : null,
        
        local_evento: eventoData.local_evento || '',
        cidade_evento: eventoData.cidade_evento || '',
        uf_evento: eventoData.uf_evento || '',
        observacoes: eventoData.observacoes || '',
        previsao_recebimento: dateToDateTimeLocalString(eventoData.previsao_recebimento) || null,

        itens: eventoData.itens?.map(item => ({
          data: item.data ? String(item.data) : '',
          descricao: item.descricao,
          tipo_unidade: item.tipo_unidade,
          quantidade: item.quantidade,
          valor_unitario: parseApiNumber(item.valor_unitario),
          uniforme_id: item.uniforme_id || null,
        })) || [],

        promotoras: eventoData.detalhesPromotoras?.map(p => ({
          promotora_id: p.promotora_id,
          data_pagamento: p.data_pagamento ? String(p.data_pagamento).split('T')[0] : null,
          uniforme_id: p.uniforme_id || null,
          diarias: p.diarias.map(d => ({
            data_trabalho: d.data_trabalho ? d.data_trabalho.substring(0, 10) : '',
            cache_dia: parseApiNumberToNull(d.cache_dia),
            horario_inicio_previsto: formatTimeForInput(d.horario_inicio_previsto) || '08:00',
            horario_fim_previsto: formatTimeForInput(d.horario_fim_previsto) || '18:00',
            permite_intervalo: d.permite_intervalo ?? true,
            tempo_intervalo_minutos: d.tempo_intervalo_minutos || 60,
          })) || []
        })) || [],

        fornecedores: eventoData.detalhesFornecedores?.map(f => ({
          fornecedor_id: f.fornecedor_id,
          valor: parseApiNumberToNull(f.valor),
          data_previsao_pagamento: dateToYyyyMmDd(safeStringToDate(f.data_previsao_pagamento)) || null,
          observacao: f.observacao || null,
          itens_entrega: f.itens_entrega?.map(item => ({
            id: item.id,
            nome_produto: item.nome_produto,
            data_hora_entrega: dateToDateTimeLocalString(item.data_hora_entrega) || '',
            entregue: item.entregue,
          })) || []
        })) || [],
      };
      reset(formData as any);
    } else if (!isEditing) {
      reset(formDefaultValues);
    }
  }, [isEditing, initialData, reset]);

  // --- HANDLERS DE AÇÃO ---

  const handleAprovarEvento = async () => {
    if (!eventoData?.id) return;
    setIsStatusChanging(true);
    try {
      await aprovarEvento(eventoData.id);
      toast.success('Evento Aprovado', { description: 'Financeiro "A Receber" gerado com sucesso.' });
      onRefresh();
    } catch (error: any) {
      toast.error('Erro ao aprovar', { description: error.response?.data?.message });
    } finally {
      setIsStatusChanging(false);
    }
  };

  const handleDownloadRelatorio = async () => {
    if (!eventoData?.id) return;
    setIsDownloading(true);
    try {
      const blob = await downloadRelatorioPdf(eventoData.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const nomeArquivo = `Relatorio_${eventoData.codigo || eventoData.id}.pdf`;
      link.setAttribute('download', nomeArquivo);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Download concluído');
    } catch (error) {
      toast.error('Erro no download', { description: 'Não foi possível gerar o PDF.' });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFinalizarEventoApi = async () => {
    if (!eventoData?.id) return;
    setIsStatusChanging(true);
    try {
      await finalizarEvento(eventoData.id);
      toast.success('Evento Finalizado!', { description: 'Contas a pagar geradas.' });
      onRefresh();
    } catch (error: any) {
      toast.error('Erro ao finalizar', { description: error.response?.data?.message });
    } finally {
      setIsStatusChanging(false);
    }
  };

  // --- AQUI ESTÁ A LÓGICA QUE VOCÊ PEDIU ---
  // Ao clicar em "Finalizar", esta função é chamada para montar a fila.
  const handleIniciarFinalizacao = () => {
    if (!eventoData) return;

    const queue: AvaliacaoQueueItem[] = [];

    // 1. Adiciona Cliente
    if (eventoData.cliente) {
      queue.push({
        id: eventoData.cliente.id,
        tipo: AvaliacaoEntidadeEnum.Cliente,
        nome: eventoData.cliente.nome_fantasia
      });
    }

    // 2. Adiciona Fornecedores
    eventoData.detalhesFornecedores?.forEach(detalhe => {
      if (detalhe.fornecedor) {
        queue.push({
          id: detalhe.fornecedor.id,
          tipo: AvaliacaoEntidadeEnum.Fornecedor,
          nome: detalhe.fornecedor.nome
        });
      }
    });

    // 3. Adiciona Promotoras
    eventoData.detalhesPromotoras?.forEach(detalhe => {
      if (detalhe.promotora) {
        queue.push({
          id: detalhe.promotora.id,
          tipo: AvaliacaoEntidadeEnum.Promotora,
          nome: detalhe.promotora.nome
        });
      }
    });

    // 4. Se houver fila, abre o modal. Se não, finaliza direto.
    if (queue.length > 0) {
      setAvaliacaoQueue(queue);
      setCurrentAvaliacaoIndex(0);
    } else {
      handleFinalizarEventoApi();
    }
  };

  const handleProximaAvaliacao = () => {
    if (currentAvaliacaoIndex < avaliacaoQueue.length - 1) {
      setCurrentAvaliacaoIndex(prev => prev + 1);
    } else {
      setAvaliacaoQueue([]);
      setCurrentAvaliacaoIndex(0);
      handleFinalizarEventoApi();
    }
  };
  // -----------------------------------------

  const handleFormSubmit: SubmitHandler<EventoFormData> = async (data) => {
    setApiError(null);
    const toUtcIsoString = (localDateTime: string | null | undefined): string | null => {
      if (!localDateTime) return null;
      try { return new Date(localDateTime).toISOString(); } catch (e) { return null; }
    };

    try {
      const dataUtc = toUtcIsoString(data.data);
      if (!dataUtc) throw new Error("Data de referência inválida.");

      const apiPayload: EventoApiPayload = {
        status: data.status,
        cliente_id: data.cliente_id,
        usuario_id: data.usuario_id && data.usuario_id > 0 ? data.usuario_id : null,
        data: dataUtc,
        data_inicio: data.data_inicio || null,
        data_fim: data.data_fim ?? null,
        local_evento: data.local_evento,
        cidade_evento: data.cidade_evento,
        uf_evento: data.uf_evento,
        observacoes: data.observacoes || null,
        tipo_evento_id: data.tipo_evento_id && data.tipo_evento_id > 0 ? data.tipo_evento_id : null,
        previsao_recebimento: toUtcIsoString(data.previsao_recebimento),
        manter_valor_manual: data.manter_valor_manual,
        valor: data.valor!,
        lucro: data.lucro ?? null,
        itens: data.itens?.map(item => ({
          ...item,
          descricao: item.descricao || null,
          tipo_unidade: item.tipo_unidade || null,
          quantidade: item.quantidade || null,
          uniforme_id: item.uniforme_id || null,
          valor_unitario: item.valor_unitario!,
          data: item.data || null
        })),
        promotoras: data.promotoras?.map(p => ({
          promotora_id: p.promotora_id,
          data_pagamento: toUtcIsoString(p.data_pagamento),
          uniforme_id: p.uniforme_id || null,
          diarias: p.diarias.map(d => ({
            data_trabalho: toUtcIsoString(d.data_trabalho)!,
            cache_dia: Number(d.cache_dia) || 0,
            horario_inicio_previsto: d.horario_inicio_previsto,
            horario_fim_previsto: d.horario_fim_previsto,
            permite_intervalo: d.permite_intervalo,
            tempo_intervalo_minutos: d.permite_intervalo ? (d.tempo_intervalo_minutos || 60) : null
          })).filter(d => d.data_trabalho !== null)
        })),
        fornecedores: data.fornecedores?.map(f => ({
          fornecedor_id: f.fornecedor_id,
          valor: f.valor ?? null,
          data_previsao_pagamento: toUtcIsoString(f.data_previsao_pagamento),
          observacao: f.observacao || null,
          itens_entrega: f.itens_entrega?.map(item => ({
            id: item.id,
            nome_produto: item.nome_produto,
            data_hora_entrega: toUtcIsoString(item.data_hora_entrega)!,
            entregue: item.entregue,
          })).filter(item => item.data_hora_entrega !== null)
        })),
      };

      await onSave(apiPayload);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar o evento.';
      setApiError(errorMessage);
    }
  };

  const onValidationErrors = (errors: any) => {
    console.error("Erros de Validação:", errors);
    toast.error('Verifique o formulário', { description: "Existem campos obrigatórios não preenchidos." });
  };

  // Modal Handlers
  const handleClienteSuccess = () => { getClientes().then(res => setClientes(res.data)); setClienteModal({ isOpen: false, data: null }); };
  const handleFornecedorSuccess = () => { getFornecedores().then(res => setAllFornecedores(res.data)); setFornecedorModal({ isOpen: false, data: null }); };
  const handlePromotoraSuccess = () => { getPromotoras().then(res => setAllPromotoras(res.data)); setPromotoraModal({ isOpen: false, data: null }); };
  const handleTipoEventoSuccess = () => { getTiposEvento().then(setTiposEvento); setIsTipoEventoModalOpen(false); };
  const handleFotoPageChange = (newPage: number) => { setCurrentFotoPage(newPage); onRefresh(newPage); };

  const tabTriggerStyle = "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-[#e30613] data-[state=active]:shadow-sm rounded-md data-[state=inactive]:text-gray-500 hover:text-gray-700 hover:bg-gray-100/50";

  return (
    <form id="evento-form" onSubmit={handleSubmit(handleFormSubmit, onValidationErrors)} className="flex flex-col h-full bg-gray-50/50 min-h-screen">
      
      {/* HEADER */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-gray-200 px-6 py-4 shadow-sm">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Títulos e Status */}
            <div className="flex items-center gap-4 w-full md:w-auto">
                {onCancel && (
                    <Button type="button" variant="ghost" size="icon" onClick={onCancel} className="md:hidden">
                        <ArrowLeftIcon className="w-5 h-5" />
                    </Button>
                )}
                <div className="flex flex-col">
                    <div className="flex items-center gap-3">
                        <h1 className="text-xl font-bold text-gray-900 tracking-tight">
                            {isEditing ? `Editar Evento` : 'Novo Orçamento'}
                        </h1>
                        {isEditing && eventoData?.codigo && (
                            <span className="text-sm font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                                #{eventoData.codigo}
                            </span>
                        )}
                        {/* Badge de Lucro (Somente se Finalizado) */}
                        {currentStatus === EventoStatusEnum.Finalizado && eventoData?.lucro !== undefined && (
                            <div className="hidden sm:flex items-center gap-1 px-3 py-0.5 rounded-full bg-gray-50 border border-gray-200 ml-2">
                                <DollarSign className="w-3 h-3 text-gray-400" />
                                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Lucro:</span>
                                <span className={cn("text-xs font-bold", (eventoData.lucro || 0) >= 0 ? 'text-green-600' : 'text-red-600')}>
                                    {formatCurrency(eventoData.lucro)}
                                </span>
                            </div>
                         )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500 hidden md:inline-block">Status atual:</span>
                        <Badge variant="outline" className={cn("rounded-md px-2 py-0.5 text-xs font-semibold capitalize", getStatusBadgeVariant(currentStatus))}>
                            {getStatusLabel(currentStatus)}
                        </Badge>
                    </div>
                </div>
            </div>

            {/* Ações */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                 {onCancel && (
                    <Button type="button" variant="ghost" onClick={onCancel} className="hidden md:flex text-gray-500 hover:text-gray-800">
                        Cancelar
                    </Button>
                 )}
                 
                 {/* Aprovação */}
                 {isEditing && currentStatus === EventoStatusEnum.Orcamento && (
                    <LoadingButton
                      type="button"
                      onClick={handleAprovarEvento}
                      isLoading={isStatusChanging}
                      disabled={isSubmitting}
                      className="bg-green-600 hover:bg-green-700 text-white border-transparent shadow-sm"
                    >
                      Aprovar Evento
                    </LoadingButton>
                 )}

                 {/* FINALIZAR - Chama handleIniciarFinalizacao para montar a fila */}
                 {isEditing && currentStatus === EventoStatusEnum.Aprovado && (
                    <LoadingButton
                      type="button"
                      onClick={handleIniciarFinalizacao}
                      isLoading={isStatusChanging}
                      disabled={isSubmitting || isAvaliacaoModalOpen} // isDirty é tratado dentro da função com aviso
                      className="bg-gray-700 hover:bg-gray-800 text-white border-transparent shadow-sm"
                    >
                      Finalizar
                    </LoadingButton>
                 )}

                 {/* Relatório */}
                 {isEditing && currentStatus === EventoStatusEnum.Finalizado && (
                    <LoadingButton
                      type="button"
                      onClick={handleDownloadRelatorio}
                      isLoading={isDownloading}
                      disabled={isSubmitting}
                      className="bg-blue-600 hover:bg-blue-700 text-white border-transparent shadow-sm"
                    >
                      {isDownloading ? 'Baixando...' : 'Relatório PDF'}
                    </LoadingButton>
                 )}
                 
                 {/* Salvar */}
                 {currentStatus !== EventoStatusEnum.Cancelado && (
                    <Button 
                        type="submit" 
                        disabled={isSubmitting || isStatusChanging} 
                        className={cn(
                            "w-full md:w-auto bg-[#e30613] hover:bg-[#c90511] text-white shadow-md transition-all",
                            isSubmitting && "opacity-80 cursor-not-allowed"
                        )}
                    >
                        {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <SaveIcon className="w-4 h-4 mr-2" />}
                        {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
                    </Button>
                 )}
            </div>
        </div>
        
        <AnimatePresence>
            {apiError && (
                <motion.div 
                    initial={{ height: 0, opacity: 0 }} 
                    animate={{ height: 'auto', opacity: 1 }} 
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                >
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700 text-sm max-w-[1600px] mx-auto">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <span className="flex-1">{apiError}</span>
                        <button type="button" onClick={() => setApiError(null)} className="text-red-500 hover:text-red-800 font-bold">✕</button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
      </header>

      {/* TABS E CONTEÚDO */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
        <div className="max-w-[1600px] mx-auto">
            <Tabs defaultValue="orcamento" className="w-full space-y-6">
                
                {/* Tab List */}
                <div className="bg-gray-200/50 p-1.5 rounded-xl inline-flex overflow-x-auto max-w-full no-scrollbar">
                    <TabsList className="bg-transparent h-auto flex gap-1 w-full justify-start">
                        <TabsTrigger value="orcamento" className={tabTriggerStyle}><FileText className="w-4 h-4" /> <span className="hidden sm:inline">Orçamento</span></TabsTrigger>
                        <TabsTrigger value="fornecedores" disabled={!showManagementTabs} className={tabTriggerStyle}><Truck className="w-4 h-4" /> <span className="hidden sm:inline">Fornecedores</span></TabsTrigger>
                        <TabsTrigger value="promotoras" disabled={!showManagementTabs} className={tabTriggerStyle}><Users className="w-4 h-4" /> <span className="hidden sm:inline">Promotoras</span></TabsTrigger>
                        <TabsTrigger value="financeiro" disabled={!isEditing} className={tabTriggerStyle}><DollarSign className="w-4 h-4" /> <span className="hidden sm:inline">Financeiro</span></TabsTrigger>
                        <TabsTrigger value="notas" disabled={!showManagementTabs} className={tabTriggerStyle}><FileSpreadsheet className="w-4 h-4" /> <span className="hidden sm:inline">Notas Fiscais</span></TabsTrigger>
                        <TabsTrigger value="fotos" disabled={!showManagementTabs} className={tabTriggerStyle}><Camera className="w-4 h-4" /> <span className="hidden sm:inline">Fotos</span></TabsTrigger>
                    </TabsList>
                </div>

                {/* Tab Content */}
                <div className="min-h-[500px]">
                    <TabsContent value="orcamento" className="outline-none">
                        <motion.div {...tabAnimation}>
                            <OrcamentoTab
                                control={control} register={register} errors={errors} watch={watch} setValue={setValue}
                                eventoId={eventoData?.id}
                                itemFields={itemFields} appendItem={appendItem} removeItem={removeItem}
                                clientes={clientes} usuarios={usuarios} tiposEvento={tiposEvento} allUniformes={allUniformes}
                                openUniformePickers={openItemUniformePickers} setOpenUniformePickers={setOpenItemUniformePickers}
                                clienteComboboxOpen={clienteComboboxOpen} setClienteComboboxOpen={setClienteComboboxOpen}
                                usuarioComboboxOpen={usuarioComboboxOpen} setUsuarioComboboxOpen={setUsuarioComboboxOpen}
                                tipoEventoComboboxOpen={tipoEventoComboboxOpen} setTipoEventoComboboxOpen={setTipoEventoComboboxOpen}
                                setIsTipoEventoModalOpen={setIsTipoEventoModalOpen}
                                showValoresSection={showValoresSection} apiError={apiError} watchedClienteId={watchedClienteId} setClienteModal={setClienteModal}
                                isDisabled={isFinalizadoLocked} isEditing={isEditing}
                            />
                        </motion.div>
                    </TabsContent>
                    
                    {/* Outras Tabs... */}
                    <TabsContent value="fornecedores" className="outline-none"><motion.div {...tabAnimation}><FornecedoresTab control={control} register={register} errors={errors} watch={watch} fornecedorFields={fornecedorFields} appendFornecedor={appendFornecedor} removeFornecedor={removeFornecedor} allFornecedores={allFornecedores} openFornecedorPickers={openFornecedorPickers} setOpenFornecedorPickers={setOpenFornecedorPickers} setFornecedorModal={setFornecedorModal} /></motion.div></TabsContent>
                    <TabsContent value="promotoras" className="outline-none"><motion.div {...tabAnimation}><PromotorasTab control={control} register={register} errors={errors} watch={watch} promotoraFields={promotoraFields} appendPromotora={appendPromotora} removePromotora={removePromotora} allPromotoras={allPromotoras} openPromotoraPickers={openPromotoraPickers} setOpenPromotoraPickers={setOpenPromotoraPickers} allUniformes={allUniformes} openUniformePickers={openPromotoraUniformePickers} setOpenUniformePickers={setOpenPromotoraUniformePickers} setPromotoraModal={setPromotoraModal} detalhesPromotoras={eventoData?.detalhesPromotoras} setValue={setValue} /></motion.div></TabsContent>
                    <TabsContent value="financeiro" className="outline-none"><motion.div {...tabAnimation}><FinanceiroTab lancamentos={eventoData?.lancamentos} clientes={clientes} promotoras={allPromotoras} fornecedores={allFornecedores} eventoAtual={eventoData ? { id: eventoData.id, codigo: eventoData.codigo || '' } : undefined} onRefresh={() => onRefresh(currentFotoPage)} /></motion.div></TabsContent>
                    <TabsContent value="notas" className="outline-none">
                        <motion.div {...tabAnimation}>
                            {eventoData?.id ? (
                                <NotasFiscaisTab eventoId={eventoData.id} eventoCodigo={eventoData.codigo || undefined} clienteNome={nomeClienteAtual} valorTotal={eventoData.valor || 0} />
                            ) : (
                                <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-xl bg-white"><FileSpreadsheet className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-500">Salve o evento para gerenciar notas fiscais.</p></div>
                            )}
                        </motion.div>
                    </TabsContent>
                    <TabsContent value="fotos" className="outline-none"><motion.div {...tabAnimation}><FotosTab fotos={eventoData?.fotos} eventoId={eventoData?.id ?? 0} pagination={fotoPaginationData} onPageChange={handleFotoPageChange} onRefresh={() => onRefresh(currentFotoPage)} /></motion.div></TabsContent>
                </div>
            </Tabs>
        </div>
      </div>

      {/* MODAIS GERAIS */}
      {clienteModal.isOpen && (<ClienteFormModal isOpen={clienteModal.isOpen} onClose={() => setClienteModal({ isOpen: false, data: null })} onSuccess={handleClienteSuccess} clienteToEdit={clienteModal.data} />)}
      {fornecedorModal.isOpen && (<FornecedorFormModal isOpen={fornecedorModal.isOpen} onClose={() => setFornecedorModal({ isOpen: false, data: null })} onSuccess={handleFornecedorSuccess} fornecedorToEdit={fornecedorModal.data} />)}
      {promotoraModal.isOpen && (<PromotoraFormModal isOpen={promotoraModal.isOpen} onClose={() => setPromotoraModal({ isOpen: false, data: null })} onSuccess={handlePromotoraSuccess} promotoraToEdit={promotoraModal.data} />)}
      {isTipoEventoModalOpen && (<TipoEventoQuickModal isOpen={isTipoEventoModalOpen} onClose={() => setIsTipoEventoModalOpen(false)} onSuccess={handleTipoEventoSuccess} />)}
      
      {/* MODAL DE AVALIAÇÃO - INTEGRADO NO FORM */}
      <Dialog open={isAvaliacaoModalOpen}>
        <DialogContent className="sm:max-w-md bg-white" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="text-xl">
              Avaliar: <span className="text-[#e30613]">{currentAvaliacaoItem?.nome}</span>
            </DialogTitle>
            <DialogDescription>
              Para finalizar, avalie os envolvidos. ({currentAvaliacaoIndex + 1} de {avaliacaoQueue.length})
            </DialogDescription>
          </DialogHeader>

          {currentAvaliacaoItem && (
            <div className="py-2">
              <AvaliacaoForm
                key={`${currentAvaliacaoItem.tipo}-${currentAvaliacaoItem.id}`}
                entidadeId={currentAvaliacaoItem.id}
                entidadeTipo={currentAvaliacaoItem.tipo}
                onAvaliacaoSucesso={handleProximaAvaliacao}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

    </form>
  );
};

export default EventoForm;