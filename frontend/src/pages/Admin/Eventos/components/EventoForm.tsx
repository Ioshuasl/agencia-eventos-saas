import { useEffect, useState } from 'react';
import { useForm, useFieldArray, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { eventoSchema, type EventoFormData } from '../../../../schemas/EventoSchema'; // Ajuste o caminho
import { EventoStatusEnum } from '../../../../enum/EventoStatusEnum'; // Ajuste o caminho

// Tipos atualizados de eventoService
import {
  type EventoInterface,
} from '../../../../types/Evento/EventoInterface'; // Ajuste o caminho
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface'; // Ajuste o caminho
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface'; // Ajuste o caminho
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface'; // Ajuste o caminho
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface'; // Ajuste o caminho

import { getClientes } from '../../../../api/Cliente/ClienteService'; // Ajuste o caminho
import { getUsuarios } from '../../../../api/Usuario/usuarioService'; // Ajuste o caminho
import { getPromotoras } from '../../../../api/Promotora/promotoraService'; // Ajuste o caminho
import { getFornecedores } from '../../../../api/Fornecedor/FornecedorService'; // Ajuste o caminho
import { type EventoApiPayload, type GetEventoByIdResponse } from '../../../../api/Evento/eventoService'; // Payload para salvar // Ajuste o caminho

// ADICIONADO: Importa o serviço para buscar os tipos de evento
import { getTiposEvento } from '@/api/Evento/tipoEventoService';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Ajuste o caminho
import { toast } from 'react-toastify';

import ClienteFormModal from '../../Clientes/components/ClienteFormModal'; // Ajuste o caminho
import FornecedorFormModal from '../../Fornecedores/components/FornecedorFormModal'; // Ajuste o caminho
import PromotoraFormModal from '../../Promotoras/components/PromotoraFormModal'; // Ajuste o caminho

import {
  parseApiNumberToNull,
  parseApiNumber,
  dateToDateTimeLocalString,
  safeStringToDate,
  dateToYyyyMmDd,
  cn
} from '../../../../lib/utils'; // Ajuste o caminho

// Importa todas as Tabs
import OrcamentoTab from './EventoForm/OrcamentoTab'; // Ajuste o caminho
import FornecedoresTab from './EventoForm/FornecedoresTab'; // Ajuste o caminho
import PromotorasTab from './EventoForm/PromotorasTab'; // Ajuste o caminho
import FotosTab from './EventoForm/FotosTab'; // Ajuste o caminho
import TipoEventoQuickModal from '../../TipoEvento/components/TipoEventoQuickModal';

// Interface de Props Atualizada
interface EventoFormProps {
  isEditing: boolean;
  // Agora espera a resposta completa da API
  initialData?: GetEventoByIdResponse;
  onSave: (data: EventoApiPayload) => Promise<EventoInterface>;
  // onRefresh agora pode receber o número da página desejada
  onRefresh: (page?: number) => void;
}

// Tipo para estado dos modais
export type ModalState<T> = {
  isOpen: boolean;
  data: T | null;
}

const formDefaultValues: EventoFormData = {
  cliente_id: 0,
  usuario_id: 0,
  status: EventoStatusEnum.Orcamento,
  data: format(new Date(), 'yyyy-MM-dd'),
  data_inicio: dateToDateTimeLocalString(new Date()),
  tipo_evento_id: 0,
  valor: 0,
  itens: [],
  promotoras: [],
  fornecedores: [],
  codigo: null,
  data_fim: null,
  valor_recebido: null,
  previsao_recebimento: null,
  valor_promotoras: null,
  previsao_pagamento: null,
  lucro: null,
};

const EventoForm = ({ isEditing, initialData, onSave, onRefresh }: EventoFormProps) => {
  const [apiError, setApiError] = useState<string | null>(null);

  // Estado para página atual das fotos
  const [currentFotoPage, setCurrentFotoPage] = useState(initialData?.fotoPagination?.currentPage || 1);

  // Extrai o evento e a paginação dos dados iniciais
  const eventoData = initialData?.evento;
  const fotoPaginationData = initialData?.fotoPagination;

  // Listas de dados para comboboxes
  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [allPromotoras, setAllPromotoras] = useState<PromotoraInterface[]>([]);
  const [allFornecedores, setAllFornecedores] = useState<FornecedorInterface[]>([]);
  
  // ADICIONADO: Estado para Tipos de Evento
  const [tiposEvento, setTiposEvento] = useState<TipoEventoInterface[]>([]);

  // Estados dos Comboboxes e Modais
  const [clienteComboboxOpen, setClienteComboboxOpen] = useState(false);
  const [usuarioComboboxOpen, setUsuarioComboboxOpen] = useState(false);
  // ADICIONADO: Estado para Combobox de Tipo de Evento
  const [tipoEventoComboboxOpen, setTipoEventoComboboxOpen] = useState(false);
  const [openPromotoraPickers, setOpenPromotoraPickers] = useState<Record<string, boolean>>({});
  const [openFornecedorPickers, setOpenFornecedorPickers] = useState<Record<string, boolean>>({});
  const [clienteModal, setClienteModal] = useState<ModalState<ClienteInterface>>({ isOpen: false, data: null });
  const [fornecedorModal, setFornecedorModal] = useState<ModalState<FornecedorInterface>>({ isOpen: false, data: null });
  const [promotoraModal, setPromotoraModal] = useState<ModalState<PromotoraInterface>>({ isOpen: false, data: null });
  const [isTipoEventoModalOpen, setIsTipoEventoModalOpen] = useState(false);

  // Hook principal do formulário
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
    // Default values atualizados para o schema refatorado
    defaultValues: {
      cliente_id: undefined,
      usuario_id: undefined,
      status: EventoStatusEnum.Orcamento,
      data: format(new Date(), 'yyyy-MM-dd'),
      data_inicio: dateToDateTimeLocalString(new Date()),
      tipo_evento_id: undefined, // <-- ALTERADO (era tipo_evento: '')
      valor: undefined,
      itens: [],
      promotoras: [],
      fornecedores: [],
      codigo: null,
      data_fim: null,
      valor_recebido: null,
      previsao_recebimento: null,
      valor_promotoras: null,
      previsao_pagamento: null,
      lucro: null,
    }
  });

  // Field Arrays
  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({ control, name: "itens" });
  const { fields: promotoraFields, append: appendPromotora, remove: removePromotora } = useFieldArray({ control, name: "promotoras" });
  const { fields: fornecedorFields, append: appendFornecedor, remove: removeFornecedor } = useFieldArray({ control, name: "fornecedores" });

  // Estados derivados
  const currentStatus = watch("status");
  const showManagementTabs = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const showValoresSection = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const watchedClienteId = watch('cliente_id');

  const isOrcamentoLocked = currentStatus === EventoStatusEnum.Aprovado;

  const fetchClientes = () => getClientes().then(setClientes);
  const fetchUsuarios = () => getUsuarios().then(setUsuarios);
  const fetchPromotoras = () => getPromotoras().then(setAllPromotoras);
  const fetchFornecedores = () => getFornecedores().then(setAllFornecedores);
  const fetchTiposEvento = () => getTiposEvento().then(setTiposEvento); // <-- Função reutilizável

  // Carregamento inicial de dados
  useEffect(() => {
    fetchClientes();
    fetchUsuarios();
    fetchPromotoras();
    fetchFornecedores();
    fetchTiposEvento(); // <-- Chama a função
  }, []);

  // Hidratação do formulário a partir de initialData
  useEffect(() => {
    // Atualiza a página atual localmente quando os dados mudam
    setCurrentFotoPage(initialData?.fotoPagination?.currentPage || 1);

    if (isEditing && eventoData) {
      const formData = {
        ...eventoData, // O eventoData já tem 'tipo_evento_id'
        // Conversões de tipo/formato
        valor: parseApiNumber(eventoData.valor, undefined), //
        valor_recebido: parseApiNumberToNull(eventoData.valor_recebido), //
        valor_promotoras: parseApiNumberToNull(eventoData.valor_promotoras), //
        lucro: parseApiNumberToNull(eventoData.lucro), //
        data: dateToYyyyMmDd(safeStringToDate(eventoData.data)) || format(new Date(), 'yyyy-MM-dd'), //
        data_inicio: dateToDateTimeLocalString(eventoData.data_inicio), //
        data_fim: dateToDateTimeLocalString(eventoData.data_fim) || null, //
        previsao_recebimento: dateToDateTimeLocalString(eventoData.previsao_recebimento) || null, //
        previsao_pagamento: dateToDateTimeLocalString(eventoData.previsao_pagamento) || null, //
        // Mapeamento de arrays aninhados
        itens: eventoData.itens?.map(item => ({
          descricao: item.descricao,
          tipo_unidade: item.tipo_unidade,
          quantidade: item.quantidade,
          valor_unitario: parseApiNumber(item.valor_unitario, 0),
        })) || [], //
        promotoras: eventoData.detalhesPromotoras?.map(p => ({
          promotora_id: p.promotora_id,
          // Mapeia diárias para o formato do formulário
          diarias: p.diarias.map(d => ({
            data_trabalho: d.data_trabalho ? d.data_trabalho.substring(0, 10) : '',
            cache_dia: parseApiNumberToNull(d.cache_dia)
          })) || []
        })) || [], //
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
      // O 'reset' vai mapear 'tipo_evento_id' do formData para o schema
      reset(formData as any); //
    } else if (!isEditing) {
      // Reset para modo de criação
      reset(formDefaultValues); //
    }
  }, [isEditing, initialData, reset]); // Depende de initialData para re-hidratar

  // Handlers dos Modais
  const handleClienteSuccess = () => { getClientes().then(setClientes); setClienteModal({ isOpen: false, data: null }); };
  const handleFornecedorSuccess = () => { getFornecedores().then(setAllFornecedores); setFornecedorModal({ isOpen: false, data: null }); };
  const handlePromotoraSuccess = () => { getPromotoras().then(setAllPromotoras); setPromotoraModal({ isOpen: false, data: null }); };
  const handleTipoEventoSuccess = () => { // <-- ADICIONAR HANDLER
    fetchTiposEvento(); // Recarrega a lista
    setIsTipoEventoModalOpen(false); // Fecha o modal
  };

  // Função de Submit do Formulário
  const handleFormSubmit: SubmitHandler<EventoFormData> = async (data) => {
    setApiError(null);
    const toUtcIsoString = (localDateTime: string | null | undefined): string | null => {
      if (!localDateTime) return null;
      try { return new Date(localDateTime).toISOString(); } catch (e) { return null; }
    };

    try {
      // Validações de data
      const dataUtc = toUtcIsoString(data.data);
      if (!dataUtc) throw new Error("Data principal inválida.");
      const dataInicioUtc = toUtcIsoString(data.data_inicio);
      if (!dataInicioUtc) throw new Error("Data de Início inválida.");

      // Monta o payload para a API (atualizado)
      const apiPayload: EventoApiPayload = {
        codigo: data.codigo ?? null,
        status: data.status,
        cliente_id: data.cliente_id,
        usuario_id: data.usuario_id,
        data: dataUtc,
        data_inicio: dataInicioUtc,
        data_fim: toUtcIsoString(data.data_fim),
        
        // --- ALTERADO ---
        tipo_evento_id: data.tipo_evento_id, //
        // tipo_evento: data.tipo_evento, // <-- REMOVIDO

        previsao_recebimento: toUtcIsoString(data.previsao_recebimento),
        previsao_pagamento: toUtcIsoString(data.previsao_pagamento),
        // Conversão para números (backend espera number)
        valor: data.valor!,
        valor_recebido: data.valor_recebido ?? null,
        valor_promotoras: data.valor_promotoras ?? null,
        lucro: data.lucro ?? null,
        // Mapeamento de arrays aninhados
        itens: data.itens?.map(item => ({
          ...item,
          valor_unitario: item.valor_unitario!,
        })),
        promotoras: data.promotoras?.map(p => ({
          promotora_id: p.promotora_id,
          diarias: p.diarias.map(d => ({
            data_trabalho: toUtcIsoString(d.data_trabalho)!,
            cache_dia: Number(d.cache_dia) || 0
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

      console.log("Payload enviado para API:", apiPayload);
      await onSave(apiPayload); // Chama a função onSave passada pelo pai

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar o evento.';
      console.error("Erro no submit:", error);
      toast.error(errorMessage);
      setApiError(errorMessage);
    }
  };

  // Handler para erros de validação do Zod
  const onValidationErrors = (errors: any) => {
    console.error("Erros de Validação:", errors);
    setApiError("Por favor, corrija os erros no formulário.");
    toast.error("Existem erros no formulário.");
  };

  // Função chamada pela FotosTab para mudar de página
  const handleFotoPageChange = (newPage: number) => {
    setCurrentFotoPage(newPage); // Atualiza estado local
    onRefresh(newPage); // Chama onRefresh do pai com a nova página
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

        <TabsList className="grid w-full grid-cols-1 md:grid-cols-4 p-1 rounded-lg">
          <TabsTrigger value="orcamento" className={tabTriggerClasses}>
            Orçamento
          </TabsTrigger>
          <TabsTrigger value="fornecedores" disabled={!showManagementTabs} className={tabTriggerClasses}>
            Fornecedores
          </TabsTrigger>
          <TabsTrigger value="promotoras" disabled={!showManagementTabs} className={tabTriggerClasses}>
            Promotoras
          </TabsTrigger>
          <TabsTrigger value="fotos" disabled={!showManagementTabs} className={tabTriggerClasses}>
            Fotos
          </TabsTrigger>
        </TabsList>

        {/* --- Conteúdo das Abas --- */}

        <TabsContent value="orcamento">
          {/* Passando os novos props para o OrcamentoTab */}
          <OrcamentoTab
            control={control} register={register} errors={errors} watch={watch} setValue={setValue}
            itemFields={itemFields} appendItem={appendItem} removeItem={removeItem}
            clientes={clientes} usuarios={usuarios} 
            tiposEvento={tiposEvento} 
            clienteComboboxOpen={clienteComboboxOpen} setClienteComboboxOpen={setClienteComboboxOpen}
            usuarioComboboxOpen={usuarioComboboxOpen} setUsuarioComboboxOpen={setUsuarioComboboxOpen}
            tipoEventoComboboxOpen={tipoEventoComboboxOpen} setTipoEventoComboboxOpen={setTipoEventoComboboxOpen} 
            setIsTipoEventoModalOpen={setIsTipoEventoModalOpen}
            showValoresSection={showValoresSection} apiError={apiError} watchedClienteId={watchedClienteId} setClienteModal={setClienteModal}
            isDisabled={isOrcamentoLocked}
            isEditing={isEditing}
          />
        </TabsContent>

        <TabsContent value="fornecedores">
          <FornecedoresTab
            control={control} register={register} errors={errors} watch={watch}
            fornecedorFields={fornecedorFields} appendFornecedor={appendFornecedor} removeFornecedor={removeFornecedor}
            allFornecedores={allFornecedores} openFornecedorPickers={openFornecedorPickers} setOpenFornecedorPickers={setOpenFornecedorPickers}
            setFornecedorModal={setFornecedorModal}
          />
        </TabsContent>

        <TabsContent value="promotoras">
          <PromotorasTab
            control={control} register={register} errors={errors} watch={watch}
            promotoraFields={promotoraFields} appendPromotora={appendPromotora} removePromotora={removePromotora}
            allPromotoras={allPromotoras} openPromotoraPickers={openPromotoraPickers} setOpenPromotoraPickers={setOpenPromotoraPickers}
            setPromotoraModal={setPromotoraModal}
            detalhesPromotoras={eventoData?.detalhesPromotoras} // Passa dados do eventoData
          />
        </TabsContent>
        
        <TabsContent value="fotos">
          <FotosTab
            fotos={eventoData?.fotos} // Passa a página atual de fotos
            eventoId={eventoData?.id ?? 0}
            pagination={fotoPaginationData} // Passa dados da paginação
            onPageChange={handleFotoPageChange} // Passa handler para mudança de página
            onRefresh={() => onRefresh(currentFotoPage)} // Refresh (upload/delete) mantém a página atual
          />
        </TabsContent>
        

      </Tabs>

      {/* --- Modais --- */}
      {clienteModal.isOpen && ( <ClienteFormModal isOpen={clienteModal.isOpen} onClose={() => setClienteModal({isOpen: false, data: null})} onSuccess={handleClienteSuccess} clienteToEdit={clienteModal.data} /> )}
      {fornecedorModal.isOpen && ( <FornecedorFormModal isOpen={fornecedorModal.isOpen} onClose={() => setFornecedorModal({isOpen: false, data: null})} onSuccess={handleFornecedorSuccess} fornecedorToEdit={fornecedorModal.data} /> )}
      {promotoraModal.isOpen && ( <PromotoraFormModal isOpen={promotoraModal.isOpen} onClose={() => setPromotoraModal({isOpen: false, data: null})} onSuccess={handlePromotoraSuccess} promotoraToEdit={promotoraModal.data} /> )}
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