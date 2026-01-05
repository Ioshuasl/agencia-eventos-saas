import { useEffect, useState } from 'react';
import { useForm, useFieldArray, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { eventoSchema, type EventoFormData } from '../../../../schemas/EventoSchema';
import { EventoStatusEnum } from '../../../../enum/EventoStatusEnum';

import {
  type EventoInterface,
} from '../../../../types/Evento/EventoInterface';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface';

import { getClientes } from '../../../../api/Cliente/ClienteService';
import { getUsuarios } from '../../../../api/Usuario/usuarioService';
import { getPromotoras } from '../../../../api/Promotora/promotoraService';
import { getFornecedores } from '../../../../api/Fornecedor/FornecedorService';
import { type EventoApiPayload, type GetEventoByIdResponse } from '../../../../api/Evento/eventoService';

import { getTiposEvento } from '@/api/Evento/tipoEventoService';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner

import ClienteFormModal from '../../Clientes/components/ClienteFormModal';
import FornecedorFormModal from '../../Fornecedores/components/FornecedorFormModal';
import PromotoraFormModal from '../../Promotoras/components/PromotoraFormModal';

import {
  parseApiNumberToNull,
  parseApiNumber,
  dateToDateTimeLocalString,
  safeStringToDate,
  dateToYyyyMmDd,
  cn
} from '../../../../lib/utils';

import OrcamentoTab from './EventoForm/OrcamentoTab';
import FornecedoresTab from './EventoForm/FornecedoresTab';
import PromotorasTab from './EventoForm/PromotorasTab';
import FotosTab from './EventoForm/FotosTab';
import TipoEventoQuickModal from '../../TipoEvento/components/TipoEventoQuickModal';
import FinanceiroTab from './EventoForm/FinanceiroTab';
import { motion } from 'framer-motion';
import { getUniformes } from '@/api/Evento/UniformeService';
import type { UniformeInterface } from '@/types/Evento/UniformeInterface';

interface EventoFormProps {
  isEditing: boolean;
  initialData?: GetEventoByIdResponse;
  onSave: (data: EventoApiPayload) => Promise<EventoInterface>;
  onRefresh: (page?: number) => void;
}

export type ModalState<T> = {
  isOpen: boolean;
  data: T | null;
}

const formDefaultValues: EventoFormData = {
  cliente_id: 0,
  usuario_id: 0,
  status: EventoStatusEnum.Orcamento,
  data: format(new Date(), 'yyyy-MM-dd'),
  data_inicio: format(new Date(), 'yyyy-MM-dd'), // Alterado para apenas data
  data_fim: null,
  local_evento: null,
  cidade_evento: null,
  uf_evento: null,
  tipo_evento_id: 0,
  manter_valor_manual: false,
  valor: null,
  itens: [],
  promotoras: [],
  fornecedores: [],
  codigo: null,
  previsao_recebimento: null,
  lucro: null,
};

const toLocalIsoString = (localDateTime: string | null | undefined): string | null => {
  if (!localDateTime) return null;
  try {
    return format(new Date(localDateTime), "yyyy-MM-dd'T'HH:mm:ss");
  } catch (e) {
    return null;
  }
};

const formatTimeForInput = (timeString: string | null | undefined): string => {
  if (!timeString) return '';
  return timeString.substring(0, 5);
};

const tabAnimation = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.3, ease: "easeOut" as const }
};

const EventoForm = ({ isEditing, initialData, onSave, onRefresh }: EventoFormProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [currentFotoPage, setCurrentFotoPage] = useState(initialData?.fotoPagination?.currentPage || 1);

  const eventoData = initialData?.evento;
  const fotoPaginationData = initialData?.fotoPagination;

  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [allPromotoras, setAllPromotoras] = useState<PromotoraInterface[]>([]);
  const [allFornecedores, setAllFornecedores] = useState<FornecedorInterface[]>([]);
  const [tiposEvento, setTiposEvento] = useState<TipoEventoInterface[]>([]);
  const [allUniformes, setAllUniformes] = useState<UniformeInterface[]>([]);
  const [openItemUniformePickers, setOpenItemUniformePickers] = useState<Record<string, boolean>>({}); //
  const [openPromotoraUniformePickers, setOpenPromotoraUniformePickers] = useState<Record<string, boolean>>({}); //

  const [clienteComboboxOpen, setClienteComboboxOpen] = useState(false);
  const [usuarioComboboxOpen, setUsuarioComboboxOpen] = useState(false);
  const [tipoEventoComboboxOpen, setTipoEventoComboboxOpen] = useState(false);
  const [openPromotoraPickers, setOpenPromotoraPickers] = useState<Record<string, boolean>>({});
  const [openFornecedorPickers, setOpenFornecedorPickers] = useState<Record<string, boolean>>({});
  const [clienteModal, setClienteModal] = useState<ModalState<ClienteInterface>>({ isOpen: false, data: null });
  const [fornecedorModal, setFornecedorModal] = useState<ModalState<FornecedorInterface>>({ isOpen: false, data: null });
  const [promotoraModal, setPromotoraModal] = useState<ModalState<PromotoraInterface>>({ isOpen: false, data: null });
  const [isTipoEventoModalOpen, setIsTipoEventoModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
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

  const fetchUsuarios = () => getUsuarios().then(setUsuarios);
  const fetchClientes = () => getClientes({ limit: 1000 }).then(res => setClientes(res.data));
  const fetchPromotoras = () => getPromotoras({ limit: 1000 }).then(res => setAllPromotoras(res.data));
  const fetchFornecedores = () => getFornecedores({ limit: 1000 }).then(res => setAllFornecedores(res.data));
  const fetchTiposEvento = () => getTiposEvento().then(setTiposEvento);
  const fetchUniformes = () => getUniformes({ limit: 1000 }).then(res => setAllUniformes(res.data));

  useEffect(() => {
    fetchClientes();
    fetchUsuarios();
    fetchPromotoras();
    fetchFornecedores();
    fetchTiposEvento();
    fetchUniformes();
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
        data_inicio: eventoData.data_inicio.substring(0, 10), // Garante YYYY-MM-DD
        data_fim: eventoData.data_fim ? eventoData.data_fim.substring(0, 10) : null,
        local_evento: eventoData.local_evento || '',
        cidade_evento: eventoData.cidade_evento || '',
        uf_evento: eventoData.uf_evento || '',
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

  const handleClienteSuccess = () => {
    getClientes().then(res => setClientes(res.data));
    setClienteModal({ isOpen: false, data: null });
  };

  const handleFornecedorSuccess = () => {
    getFornecedores().then(res => setAllFornecedores(res.data));
    setFornecedorModal({ isOpen: false, data: null });
  };

  const handlePromotoraSuccess = () => {
    getPromotoras().then(res => setAllPromotoras(res.data));
    setPromotoraModal({ isOpen: false, data: null });
  };
  const handleTipoEventoSuccess = () => { fetchTiposEvento(); setIsTipoEventoModalOpen(false); };

  const handleFormSubmit: SubmitHandler<EventoFormData> = async (data) => {
    setApiError(null);
    const toUtcIsoString = (localDateTime: string | null | undefined): string | null => {
      if (!localDateTime) return null;
      try { return new Date(localDateTime).toISOString(); } catch (e) { return null; }
    };

    try {
      const dataUtc = toUtcIsoString(data.data);
      if (!dataUtc) throw new Error("Data principal inválida.");
      const dataInicioFormatada = toLocalIsoString(data.data_inicio);
      if (!dataInicioFormatada) throw new Error("Data de Início inválida.");

      const apiPayload: EventoApiPayload = {
        status: data.status,
        cliente_id: data.cliente_id,
        usuario_id: data.usuario_id,
        data: dataUtc,
        data_inicio: data.data_inicio, // Envia YYYY-MM-DD diretamente
        data_fim: data.data_fim ?? null,       // Envia YYYY-MM-DD diretamente
        local_evento: data.local_evento,
        cidade_evento: data.cidade_evento,
        uf_evento: data.uf_evento,
        tipo_evento_id: data.tipo_evento_id,
        previsao_recebimento: toUtcIsoString(data.previsao_recebimento),
        manter_valor_manual: data.manter_valor_manual,
        valor: data.valor!,
        lucro: data.lucro ?? null,
        itens: data.itens?.map(item => ({
          ...item,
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
          itens_entrega: f.itens_entrega?.map(item => ({
            id: item.id,
            nome_produto: item.nome_produto,
            data_hora_entrega: toUtcIsoString(item.data_hora_entrega)!,
            entregue: item.entregue,
          })).filter(item => item.data_hora_entrega !== null)
        })),
      };

      console.log("Payload enviado:", apiPayload);
      await onSave(apiPayload);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar o evento.';
      console.error("Erro no submit:", error);

      // 👇 [MUDANÇA] Sonner
      toast.error('Erro ao salvar', {
        description: errorMessage
      });
      setApiError(errorMessage);
    }
  };

  const onValidationErrors = (errors: any) => {
    console.error("Erros de Validação:", errors);
    // 👇 [MUDANÇA] Sonner
    toast.error('Formulário inválido', {
      description: "Existem erros de preenchimento. Verifique os campos."
    });
  };

  const handleFotoPageChange = (newPage: number) => {
    setCurrentFotoPage(newPage);
    onRefresh(newPage);
  };

  const tabTriggerClasses = cn(
    "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613]",
    "disabled:pointer-events-none disabled:opacity-50",
    "data-[state=active]:bg-[#e30613] data-[state=active]:text-white data-[state=active]:shadow-md"
  );

  return (
    <form id="evento-form" onSubmit={handleSubmit(handleFormSubmit, onValidationErrors)} className="space-y-6">

      <Tabs defaultValue="orcamento" className="w-full">
        <TabsList className="grid w-full grid-cols-1 md:grid-cols-5 p-1 rounded-lg bg-gray-100/80">
          <TabsTrigger value="orcamento" className={tabTriggerClasses}>Orçamento</TabsTrigger>
          <TabsTrigger value="fornecedores" disabled={!showManagementTabs} className={tabTriggerClasses}>Fornecedores</TabsTrigger>
          <TabsTrigger value="promotoras" disabled={!showManagementTabs} className={tabTriggerClasses}>Promotoras</TabsTrigger>
          <TabsTrigger value="financeiro" disabled={!isEditing} className={tabTriggerClasses}>Financeiro</TabsTrigger>
          <TabsTrigger value="fotos" disabled={!showManagementTabs} className={tabTriggerClasses}>Fotos</TabsTrigger>
        </TabsList>

        <TabsContent value="orcamento" className="mt-4 outline-none">
          <motion.div {...tabAnimation}>
            <OrcamentoTab
              control={control} register={register} errors={errors} watch={watch} setValue={setValue}
              itemFields={itemFields} appendItem={appendItem} removeItem={removeItem}
              clientes={clientes} usuarios={usuarios}
              tiposEvento={tiposEvento}
              allUniformes={allUniformes}
              openUniformePickers={openItemUniformePickers}
              setOpenUniformePickers={setOpenItemUniformePickers}
              clienteComboboxOpen={clienteComboboxOpen} setClienteComboboxOpen={setClienteComboboxOpen}
              usuarioComboboxOpen={usuarioComboboxOpen} setUsuarioComboboxOpen={setUsuarioComboboxOpen}
              tipoEventoComboboxOpen={tipoEventoComboboxOpen} setTipoEventoComboboxOpen={setTipoEventoComboboxOpen}
              setIsTipoEventoModalOpen={setIsTipoEventoModalOpen}
              showValoresSection={showValoresSection} apiError={apiError} watchedClienteId={watchedClienteId} setClienteModal={setClienteModal}
              isDisabled={isFinalizadoLocked}
              isEditing={isEditing}
            />
          </motion.div>
        </TabsContent>

        <TabsContent value="fornecedores" className="mt-4 outline-none">
          <motion.div {...tabAnimation}>
            <FornecedoresTab
              control={control} register={register} errors={errors} watch={watch}
              fornecedorFields={fornecedorFields} appendFornecedor={appendFornecedor} removeFornecedor={removeFornecedor}
              allFornecedores={allFornecedores} openFornecedorPickers={openFornecedorPickers} setOpenFornecedorPickers={setOpenFornecedorPickers}
              setFornecedorModal={setFornecedorModal}
            />
          </motion.div>
        </TabsContent>

        <TabsContent value="promotoras" className="mt-4 outline-none">
          <motion.div {...tabAnimation}>
            <PromotorasTab
              control={control} register={register} errors={errors} watch={watch}
              promotoraFields={promotoraFields} appendPromotora={appendPromotora} removePromotora={removePromotora}
              allPromotoras={allPromotoras} openPromotoraPickers={openPromotoraPickers} setOpenPromotoraPickers={setOpenPromotoraPickers}
              allUniformes={allUniformes}
              openUniformePickers={openPromotoraUniformePickers}
              setOpenUniformePickers={setOpenPromotoraUniformePickers}
              setPromotoraModal={setPromotoraModal}
              detalhesPromotoras={eventoData?.detalhesPromotoras}
            />
          </motion.div>
        </TabsContent>

        <TabsContent value="financeiro" className="mt-4 outline-none">
          <motion.div {...tabAnimation}>
            <FinanceiroTab
              lancamentos={eventoData?.lancamentos}
              clientes={clientes}
              promotoras={allPromotoras}
              fornecedores={allFornecedores}
              eventoAtual={eventoData ? { id: eventoData.id, codigo: eventoData.codigo || '' } : undefined}
              onRefresh={() => onRefresh(currentFotoPage)}
            />
          </motion.div>
        </TabsContent>

        <TabsContent value="fotos" className="mt-4 outline-none">
          <motion.div {...tabAnimation}>
            <FotosTab
              fotos={eventoData?.fotos}
              eventoId={eventoData?.id ?? 0}
              pagination={fotoPaginationData}
              onPageChange={handleFotoPageChange}
              onRefresh={() => onRefresh(currentFotoPage)}
            />
          </motion.div>
        </TabsContent>
      </Tabs>

      {clienteModal.isOpen && (<ClienteFormModal isOpen={clienteModal.isOpen} onClose={() => setClienteModal({ isOpen: false, data: null })} onSuccess={handleClienteSuccess} clienteToEdit={clienteModal.data} />)}
      {fornecedorModal.isOpen && (<FornecedorFormModal isOpen={fornecedorModal.isOpen} onClose={() => setFornecedorModal({ isOpen: false, data: null })} onSuccess={handleFornecedorSuccess} fornecedorToEdit={fornecedorModal.data} />)}
      {promotoraModal.isOpen && (<PromotoraFormModal isOpen={promotoraModal.isOpen} onClose={() => setPromotoraModal({ isOpen: false, data: null })} onSuccess={handlePromotoraSuccess} promotoraToEdit={promotoraModal.data} />)}
      {isTipoEventoModalOpen && (
        <TipoEventoQuickModal
          isOpen={isTipoEventoModalOpen}
          onClose={() => setIsTipoEventoModalOpen(false)}
          onSuccess={handleTipoEventoSuccess}
        />
      )}
    </form>
  );
};

export default EventoForm;