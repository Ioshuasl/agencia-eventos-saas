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
  FileSpreadsheet,
  CheckCircle,
  Download,
  X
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
    case EventoStatusEnum.Orcamento: return "bg-blue-50 text-blue-700 border-blue-200";
    case EventoStatusEnum.Aprovado: return "bg-green-50 text-green-700 border-green-200";
    case EventoStatusEnum.Finalizado: return "bg-gray-50 text-gray-700 border-gray-200";
    case EventoStatusEnum.Cancelado: return "bg-red-50 text-red-700 border-red-200";
    default: return "bg-gray-50 text-gray-600 border-gray-200";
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

// Tabs Config
const TABS = [
  { id: 'orcamento', label: 'Orçamento', icon: FileText, show: true },
  { id: 'fornecedores', label: 'Fornecedores', icon: Truck, show: (status: string, isEditing: boolean) => isEditing && status !== EventoStatusEnum.Orcamento },
  { id: 'promotoras', label: 'Promotoras', icon: Users, show: (status: string, isEditing: boolean) => isEditing && status !== EventoStatusEnum.Orcamento },
  { id: 'financeiro', label: 'Financeiro', icon: DollarSign, show: (_: string, isEditing: boolean) => isEditing },
  { id: 'notas', label: 'Notas Fiscais', icon: FileSpreadsheet, show: (status: string, isEditing: boolean) => isEditing && status !== EventoStatusEnum.Orcamento },
  { id: 'fotos', label: 'Fotos', icon: Camera, show: (status: string, isEditing: boolean) => isEditing && status !== EventoStatusEnum.Orcamento },
];

const EventoForm = ({ isEditing, initialData, onSave, onRefresh, onCancel }: EventoFormProps) => {
  const [activeTab, setActiveTab] = useState('orcamento');
  const [apiError, setApiError] = useState<string | null>(null);
  const [currentFotoPage, setCurrentFotoPage] = useState(initialData?.fotoPagination?.currentPage || 1);
  
  // States de Ações
  const [isStatusChanging, setIsStatusChanging] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Lógica de Avaliação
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

  // Modais Auxiliares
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
  const showValoresSection = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const watchedClienteId = watch('cliente_id');
  const isFinalizadoLocked = currentStatus === EventoStatusEnum.Finalizado;
  const nomeClienteAtual = clientes.find(c => c.id === watchedClienteId)?.nome_fantasia;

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

  const handleAprovarEvento = async () => {
    if (!eventoData?.id) return;
    setIsStatusChanging(true);
    try {
      await aprovarEvento(eventoData.id);
      toast.success('Evento Aprovado');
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
      link.setAttribute('download', `Relatorio_${eventoData.codigo}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download concluído');
    } catch (error) {
      toast.error('Erro no download');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFinalizarEventoApi = async () => {
    if (!eventoData?.id) return;
    setIsStatusChanging(true);
    try {
      await finalizarEvento(eventoData.id);
      toast.success('Evento Finalizado!');
      onRefresh();
    } catch (error: any) {
      toast.error('Erro ao finalizar', { description: error.response?.data?.message });
    } finally {
      setIsStatusChanging(false);
    }
  };

  const handleIniciarFinalizacao = () => {
    if (!eventoData) return;
    const queue: AvaliacaoQueueItem[] = [];
    if (eventoData.cliente) queue.push({ id: eventoData.cliente.id, tipo: AvaliacaoEntidadeEnum.Cliente, nome: eventoData.cliente.nome_fantasia });
    eventoData.detalhesFornecedores?.forEach(detalhe => { if (detalhe.fornecedor) queue.push({ id: detalhe.fornecedor.id, tipo: AvaliacaoEntidadeEnum.Fornecedor, nome: detalhe.fornecedor.nome }); });
    eventoData.detalhesPromotoras?.forEach(detalhe => { if (detalhe.promotora) queue.push({ id: detalhe.promotora.id, tipo: AvaliacaoEntidadeEnum.Promotora, nome: detalhe.promotora.nome }); });
    if (queue.length > 0) { setAvaliacaoQueue(queue); setCurrentAvaliacaoIndex(0); } else { handleFinalizarEventoApi(); }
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

  const handleFormSubmit: SubmitHandler<EventoFormData> = async (data) => {
      setApiError(null);
      try {
           const toUtcIsoString = (localDateTime: string | null | undefined): string | null => {
              if (!localDateTime) return null;
              try { return new Date(localDateTime).toISOString(); } catch (e) { return null; }
            };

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
          const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar.';
          setApiError(errorMessage);
          toast.error("Erro ao salvar", { description: errorMessage });
      }
  };

  const onValidationErrors = () => {
    toast.error('Campos obrigatórios', { description: "Verifique o formulário.", });
  };

  const handleClienteSuccess = () => { getClientes().then(res => setClientes(res.data)); setClienteModal({ isOpen: false, data: null }); };
  const handleFornecedorSuccess = () => { getFornecedores().then(res => setAllFornecedores(res.data)); setFornecedorModal({ isOpen: false, data: null }); };
  const handlePromotoraSuccess = () => { getPromotoras().then(res => setAllPromotoras(res.data)); setPromotoraModal({ isOpen: false, data: null }); };
  const handleTipoEventoSuccess = () => { getTiposEvento().then(setTiposEvento); setIsTipoEventoModalOpen(false); };
  const handleFotoPageChange = (newPage: number) => { setCurrentFotoPage(newPage); onRefresh(newPage); };

  return (
    <form id="evento-form" onSubmit={handleSubmit(handleFormSubmit, onValidationErrors)} className="flex flex-col h-full bg-gray-50/50 min-h-[calc(100vh-4rem)]">
      
      {/* HEADER RESPONSIVO 
          Mobile: Flex Column (Info em cima, Botões em baixo)
          Desktop: Flex Row (Info na esquerda, Botões na direita)
      */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            
            {/* INFORMAÇÕES (TÍTULO, CÓDIGO, STATUS) */}
            <div className="flex items-start md:items-center justify-between w-full md:w-auto">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                         {/* Botão voltar só aparece no Mobile aqui se quiser, ou pode ser um link externo */}
                         {onCancel && (
                             <button type="button" onClick={onCancel} className="md:hidden text-gray-500 mr-1">
                                <ArrowLeftIcon className="w-5 h-5" />
                             </button>
                         )}
                         <h1 className="text-lg md:text-xl font-bold text-gray-900 tracking-tight leading-none">
                            {isEditing ? `Editar Evento` : 'Novo Orçamento'}
                         </h1>
                         {isEditing && eventoData?.codigo && (
                            <span className="text-xs font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                                #{eventoData.codigo}
                            </span>
                         )}
                    </div>
                    
                    <div className="flex items-center gap-2 mt-1.5">
                         <span className={cn("text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border", getStatusBadgeVariant(currentStatus))}>
                            {getStatusLabel(currentStatus)}
                         </span>
                         
                         {/* Lucro (Exibição Mobile e Desktop) */}
                         {currentStatus === EventoStatusEnum.Finalizado && eventoData?.lucro !== undefined && (
                            <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded border bg-gray-50", (eventoData.lucro || 0) >= 0 ? 'text-green-600 border-green-200' : 'text-red-600 border-red-200')}>
                                Lucro: {formatCurrency(eventoData.lucro)}
                            </span>
                         )}
                    </div>
                </div>
            </div>

            {/* AÇÕES (BOTÕES) 
                Mobile: Row abaixo do título (w-full, scroll se precisar)
                Desktop: Row na direita (w-auto)
            */}
            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto md:overflow-visible pb-1 md:pb-0 no-scrollbar justify-start md:justify-end">
                 {onCancel && (
                    <button type="button" onClick={onCancel} className="hidden md:block px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium whitespace-nowrap">
                        Cancelar
                    </button>
                 )}
                 
                 {/* Botão Aprovar */}
                 {isEditing && currentStatus === EventoStatusEnum.Orcamento && (
                    <button
                      type="button"
                      onClick={handleAprovarEvento}
                      disabled={isSubmitting || isStatusChanging}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors whitespace-nowrap shadow-sm"
                    >
                      {isStatusChanging ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle className="w-4 h-4"/>}
                      Aprovar
                    </button>
                 )}

                 {/* Botão Finalizar */}
                 {isEditing && currentStatus === EventoStatusEnum.Aprovado && (
                    <button
                      type="button"
                      onClick={handleIniciarFinalizacao}
                      disabled={isSubmitting || isStatusChanging || isAvaliacaoModalOpen}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-lg text-sm font-medium hover:bg-gray-900 disabled:opacity-50 transition-colors whitespace-nowrap shadow-sm"
                    >
                      {isStatusChanging ? <Loader2 className="w-4 h-4 animate-spin"/> : null}
                      Finalizar
                    </button>
                 )}

                 {/* Botão Relatório */}
                 {isEditing && currentStatus === EventoStatusEnum.Finalizado && (
                    <button
                      type="button"
                      onClick={handleDownloadRelatorio}
                      disabled={isSubmitting || isDownloading}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shadow-sm"
                    >
                      {isDownloading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Download className="w-4 h-4"/>}
                      Relatório
                    </button>
                 )}
                 
                 {/* Botão Salvar (Principal) */}
                 {currentStatus !== EventoStatusEnum.Cancelado && (
                    <button 
                        type="submit" 
                        disabled={isSubmitting || isStatusChanging} 
                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2 bg-[#e30613] text-white rounded-lg text-sm font-medium hover:bg-[#c90511] disabled:opacity-50 shadow-sm transition-colors whitespace-nowrap"
                    >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <SaveIcon className="w-4 h-4" />}
                        {isSubmitting ? '...' : 'Salvar'}
                    </button>
                 )}
            </div>
        </div>
        
        {/* Erro API */}
        <AnimatePresence>
            {apiError && (
                <motion.div 
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden mt-2"
                >
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-700 text-sm max-w-7xl mx-auto">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <span className="flex-1 font-medium">{apiError}</span>
                        <button type="button" onClick={() => setApiError(null)} className="p-1 hover:bg-red-100 rounded"><X className="w-4 h-4"/></button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
      </header>

      {/* TABS SCROLLÁVEIS & CONTEÚDO */}
      <div className="flex-1 overflow-y-auto bg-gray-50/50">
        <div className="max-w-7xl mx-auto p-4 md:p-6 pb-24 md:pb-6">
            
            {/* Tab Navigation (Scroll Horizontal Mobile) */}
            <div className="mb-6 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide">
               <div className="flex gap-2 min-w-max border-b border-gray-200/60 pb-1">
                  {TABS.map((tab) => {
                     const isVisible = typeof tab.show === 'function' ? tab.show(currentStatus, isEditing) : tab.show;
                     if (!isVisible) return null;

                     const isActive = activeTab === tab.id;
                     return (
                       <button
                         key={tab.id}
                         type="button"
                         onClick={() => setActiveTab(tab.id)}
                         className={cn(
                           "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap select-none",
                           isActive 
                             ? "bg-white text-[#e30613] shadow-sm ring-1 ring-gray-200" 
                             : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/50"
                         )}
                       >
                         <tab.icon className={cn("w-4 h-4", isActive ? "text-[#e30613]" : "text-gray-400")} />
                         {tab.label}
                       </button>
                     );
                  })}
               </div>
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
                <AnimatePresence mode='wait'>
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        transition={{ duration: 0.15 }}
                    >
                        {activeTab === 'orcamento' && (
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
                        )}
                        {activeTab === 'fornecedores' && (
                            <FornecedoresTab control={control} register={register} errors={errors} watch={watch} fornecedorFields={fornecedorFields} appendFornecedor={appendFornecedor} removeFornecedor={removeFornecedor} allFornecedores={allFornecedores} openFornecedorPickers={openFornecedorPickers} setOpenFornecedorPickers={setOpenFornecedorPickers} setFornecedorModal={setFornecedorModal} />
                        )}
                        {activeTab === 'promotoras' && (
                            <PromotorasTab control={control} register={register} errors={errors} watch={watch} promotoraFields={promotoraFields} appendPromotora={appendPromotora} removePromotora={removePromotora} allPromotoras={allPromotoras} openPromotoraPickers={openPromotoraPickers} setOpenPromotoraPickers={setOpenPromotoraPickers} allUniformes={allUniformes} openUniformePickers={openPromotoraUniformePickers} setOpenUniformePickers={setOpenPromotoraUniformePickers} setPromotoraModal={setPromotoraModal} detalhesPromotoras={eventoData?.detalhesPromotoras} setValue={setValue} />
                        )}
                        {activeTab === 'financeiro' && (
                            <FinanceiroTab lancamentos={eventoData?.lancamentos} clientes={clientes} promotoras={allPromotoras} fornecedores={allFornecedores} eventoAtual={eventoData ? { id: eventoData.id, codigo: eventoData.codigo || '' } : undefined} onRefresh={() => onRefresh(currentFotoPage)} />
                        )}
                        {activeTab === 'notas' && (
                             eventoData?.id ? (
                                <NotasFiscaisTab eventoId={eventoData.id} eventoCodigo={eventoData.codigo || undefined} clienteNome={nomeClienteAtual} valorTotal={eventoData.valor || 0} />
                            ) : (
                                <div className="p-8 text-center border border-dashed border-gray-300 rounded-xl bg-white">
                                    <FileSpreadsheet className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-500 text-sm">Salve o evento para gerenciar notas.</p>
                                </div>
                            )
                        )}
                        {activeTab === 'fotos' && (
                            <FotosTab fotos={eventoData?.fotos} eventoId={eventoData?.id ?? 0} pagination={fotoPaginationData} onPageChange={handleFotoPageChange} onRefresh={() => onRefresh(currentFotoPage)} />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
      </div>

      {/* MODAIS GERAIS (Mantidos) */}
      {clienteModal.isOpen && (<ClienteFormModal isOpen={clienteModal.isOpen} onClose={() => setClienteModal({ isOpen: false, data: null })} onSuccess={handleClienteSuccess} clienteToEdit={clienteModal.data} />)}
      {fornecedorModal.isOpen && (<FornecedorFormModal isOpen={fornecedorModal.isOpen} onClose={() => setFornecedorModal({ isOpen: false, data: null })} onSuccess={handleFornecedorSuccess} fornecedorToEdit={fornecedorModal.data} />)}
      {promotoraModal.isOpen && (<PromotoraFormModal isOpen={promotoraModal.isOpen} onClose={() => setPromotoraModal({ isOpen: false, data: null })} onSuccess={handlePromotoraSuccess} promotoraToEdit={promotoraModal.data} />)}
      {isTipoEventoModalOpen && (<TipoEventoQuickModal isOpen={isTipoEventoModalOpen} onClose={() => setIsTipoEventoModalOpen(false)} onSuccess={handleTipoEventoSuccess} />)}
      
      {/* AVALIAÇÃO MODAL */}
      {isAvaliacaoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
           <div className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Avaliar: <span className="text-[#e30613]">{currentAvaliacaoItem?.nome}</span></h3>
                    <p className="text-xs text-gray-500">Passo {currentAvaliacaoIndex + 1} de {avaliacaoQueue.length}</p>
                  </div>
              </div>
              <div className="p-4 bg-gray-50">
                  {currentAvaliacaoItem && (
                    <AvaliacaoForm
                        key={`${currentAvaliacaoItem.tipo}-${currentAvaliacaoItem.id}`}
                        entidadeId={currentAvaliacaoItem.id}
                        entidadeTipo={currentAvaliacaoItem.tipo}
                        onAvaliacaoSucesso={handleProximaAvaliacao}
                    />
                  )}
              </div>
           </div>
        </div>
      )}
    </form>
  );
};

export default EventoForm;