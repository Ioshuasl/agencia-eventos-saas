import { useEffect, useState } from 'react';
import { useForm, useFieldArray, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
// Importa o schema refatorado
import { eventoSchema, type EventoFormData } from '../../../../schemas/EventoSchema'; 
import { EventoStatusEnum } from '../../../../enum/EventoStatusEnum';

import { type EventoInterface } from '../../../../types/Evento/EventoInterface';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface';
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface';

import { getClientes } from '../../../../api/Cliente/ClienteService';
import { getUsuarios } from '../../../../api/Usuario/usuarioService';
import { getPromotoras } from '../../../../api/Promotora/promotoraService';
import { getFornecedores } from '../../../../api/Fornecedor/FornecedorService';
// Importa o payload refatorado
import { type EventoApiPayload } from '../../../../api/Evento/eventoService'; 

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from 'react-toastify';

import ClienteFormModal from '../../Clientes/components/ClienteFormModal';
import FornecedorFormModal from '../../Fornecedores/components/FornecedorFormModal';
import PromotoraFormModal from '../../Promotoras/components/PromotoraFormModal';

import {
  parseApiNumberToNull,
  parseApiNumber,
  dateToDateTimeLocalString,
  safeStringToDate,
  dateToYyyyMmDd
} from '../../../../lib/utils'

import OrcamentoTab from './EventoForm/OrcamentoTab';
import FornecedoresTab from './EventoForm/FornecedoresTab';
import PromotorasTab from './EventoForm/PromotorasTab';
import FormularioTab from './EventoForm/FormularioTab'; 
import FotosTab from './EventoForm/FotosTab';


interface EventoFormProps {
  isEditing: boolean;
  initialData?: EventoInterface;
  onSave: (data: EventoApiPayload) => Promise<EventoInterface>;
  onRefresh: () => void;
}

// Tipo para o estado dos modais (exportado para os filhos)
export type ModalState<T> = {
  isOpen: boolean;
  data: T | null;
}

const EventoForm = ({ isEditing, initialData, onSave, onRefresh }: EventoFormProps) => {
  const [apiError, setApiError] = useState<string | null>(null);

  // Listas de dados para comboboxes
  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [allPromotoras, setAllPromotoras] = useState<PromotoraInterface[]>([]);
  const [allFornecedores, setAllFornecedores] = useState<FornecedorInterface[]>([]);

  // Estados dos Comboboxes (passados para OrcamentoTab)
  const [clienteComboboxOpen, setClienteComboboxOpen] = useState(false);
  const [usuarioComboboxOpen, setUsuarioComboboxOpen] = useState(false);
  const [openPromotoraPickers, setOpenPromotoraPickers] = useState<Record<string, boolean>>({});
  const [openFornecedorPickers, setOpenFornecedorPickers] = useState<Record<string, boolean>>({});

  // Estados dos Modais (passados para as 3 abas)
  const [clienteModal, setClienteModal] = useState<ModalState<ClienteInterface>>({ isOpen: false, data: null });
  const [fornecedorModal, setFornecedorModal] = useState<ModalState<FornecedorInterface>>({ isOpen: false, data: null });
  const [promotoraModal, setPromotoraModal] = useState<ModalState<PromotoraInterface>>({ isOpen: false, data: null });

  // Hook principal do formulário
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    control,
    watch,
    setValue
  } = useForm<EventoFormData>({ // <-- Usa o tipo EventoFormData refatorado
    resolver: zodResolver(eventoSchema) as Resolver<EventoFormData>,
    defaultValues: {
      cliente_id: undefined,
      usuario_id: undefined,
      status: EventoStatusEnum.Orcamento,
      data: format(new Date(), 'yyyy-MM-dd'),
      data_inicio: dateToDateTimeLocalString(new Date()),
      tipo_evento: '',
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

  // Gerenciadores de Field Array (passados para as abas)
  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
    control,
    name: "itens"
  });

  const { fields: promotoraFields, append: appendPromotora, remove: removePromotora } = useFieldArray({
    control,
    name: "promotoras" 
  });

  const { fields: fornecedorFields, append: appendFornecedor, remove: removeFornecedor } = useFieldArray({
    control,
    name: "fornecedores"
  });

  const currentStatus = watch("status");
  const showManagementTabs = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const showValoresSection = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const watchedClienteId = watch('cliente_id');

  useEffect(() => {
    getClientes().then(setClientes);
    getUsuarios().then(setUsuarios);
    getPromotoras().then(setAllPromotoras);
    getFornecedores().then(setAllFornecedores);
  }, []);

  // --- useEffect de hidratação (Atualizado para `diarias`) ---
  useEffect(() => {
    if (isEditing && initialData) {
      const formData = {
        ...initialData,
        valor: parseApiNumber(initialData.valor, 0), // O schema espera um número
        valor_recebido: parseApiNumberToNull(initialData.valor_recebido),
        valor_promotoras: parseApiNumberToNull(initialData.valor_promotoras),
        lucro: parseApiNumberToNull(initialData.lucro),
        data: dateToYyyyMmDd(safeStringToDate(initialData.data)) || format(new Date(), 'yyyy-MM-dd'),
        data_inicio: dateToDateTimeLocalString(initialData.data_inicio),
        data_fim: dateToDateTimeLocalString(initialData.data_fim) || null,
        previsao_recebimento: dateToDateTimeLocalString(initialData.previsao_recebimento) || null,
        previsao_pagamento: dateToDateTimeLocalString(initialData.previsao_pagamento) || null,
        itens: initialData.itens?.map(item => ({
          descricao: item.descricao,
          tipo_unidade: item.tipo_unidade,
          quantidade: item.quantidade,
          valor_unitario: parseApiNumber(item.valor_unitario, 0),
        })) || [],
        
        promotoras: initialData.detalhesPromotoras?.map(p => ({
          promotora_id: p.promotora_id,
          diarias: p.diarias.map(d => ({
            data_trabalho: dateToYyyyMmDd(safeStringToDate(d.data_trabalho)) || '',
            cache_dia: parseApiNumberToNull(d.cache_dia)
          })) || [] 
        })) || [],
        
        fornecedores: initialData.detalhesFornecedores?.map(f => ({
          fornecedor_id: f.fornecedor_id,
          valor: parseApiNumberToNull(f.valor),
          item_descricao: f.item_descricao ?? null
        })) || [],
        
      };
      reset(formData as any); 
    } else if (!isEditing) {
      // Reset para criação
      reset({
        cliente_id: undefined,
        usuario_id: undefined,
        status: EventoStatusEnum.Orcamento,
        data: format(new Date(), 'yyyy-MM-dd'),
        data_inicio: dateToDateTimeLocalString(new Date()),
        data_fim: null,
        tipo_evento: '',
        codigo: null,
        valor: undefined,
        itens: [],
        promotoras: [],
        fornecedores: [],
        valor_recebido: null,
        previsao_recebimento: null,
        valor_promotoras: null,
        previsao_pagamento: null,
        lucro: null,
      });
    }
  }, [isEditing, initialData, reset]);


  // --- Handlers dos Modais (Sem alteração) ---
  const handleClienteSuccess = () => {
    toast.success("Lista de clientes atualizada!");
    getClientes().then(setClientes);
    setClienteModal({ isOpen: false, data: null });
  };
  const handleFornecedorSuccess = () => {
    toast.success("Lista de fornecedores atualizada!");
    getFornecedores().then(setAllFornecedores);
    setFornecedorModal({ isOpen: false, data: null });
  };
  const handlePromotoraSuccess = () => {
    toast.success("Lista de promotoras atualizada!");
    getPromotoras().then(setAllPromotoras);
    setPromotoraModal({ isOpen: false, data: null });
  };

  // --- (INÍCIO DA CORREÇÃO) ---
  // A lógica de submit precisa estar dentro de um `try...catch`
  const handleFormSubmit: SubmitHandler<EventoFormData> = async (data) => {
    setApiError(null);

    // Helper para converter datas locais (ou YYYY-MM-DD) para ISO String UTC
    // Esta função CRIA um objeto Date a partir da string e CHAMA .toISOString() nele.
    const toUtcIsoString = (localDateTime: string | null | undefined): string | null => {
      if (!localDateTime) return null;
      try {
        // new Date("2025-10-27") -> Cria data UTC
        // new Date("2025-10-27T14:30") -> Cria data local e converte
        return new Date(localDateTime).toISOString();
      } catch (e) {
        return null;
      }
    };

    try {
      // Validações manuais de data que o helper não pega
      const dataUtc = toUtcIsoString(data.data);
      if (!dataUtc) {
        toast.error("Data principal inválida.");
        setApiError("Data principal inválida.");
        return; 
      }

      const dataInicioUtc = toUtcIsoString(data.data_inicio);
      if (!dataInicioUtc) {
        toast.error("Data de Início inválida.");
        setApiError("Data de Início inválida.");
        return; 
      }
    
      // O tipo `data` vindo do useForm já corresponde ao EventoFormData
      // Precisamos mapeá-lo para o EventoApiPayload
      const apiPayload: EventoApiPayload = {
        codigo: data.codigo ?? null,
        status: data.status,
        cliente_id: data.cliente_id,
        usuario_id: data.usuario_id,
        data: dataUtc, // Data principal
        data_inicio: dataInicioUtc,
        data_fim: toUtcIsoString(data.data_fim),
        tipo_evento: data.tipo_evento,
        previsao_recebimento: toUtcIsoString(data.previsao_recebimento), // Convertido para UTC
        previsao_pagamento: toUtcIsoString(data.previsao_pagamento), // Convertido para UTC
        valor: data.valor!, // O schema garante que é um número
        valor_recebido: data.valor_recebido ?? 0,
        valor_promotoras: data.valor_promotoras ?? 0,
        lucro: data.lucro ?? 0,
        itens: data.itens?.map(item => ({
          ...item,
          valor_unitario: item.valor_unitario!,
        })),

        // ESTA É A FORMA CORRETA
        // Mapeia os dados do formulário (com diárias) para o payload da API
        promotoras: data.promotoras?.map(p => ({
          promotora_id: p.promotora_id,
          diarias: p.diarias.map(d => ({
            // USA A FUNÇÃO HELPER 'toUtcIsoString'
            // 'd.data_trabalho' é uma string "YYYY-MM-DD"
            data_trabalho: toUtcIsoString(d.data_trabalho)!, 
            cache_dia: Number(d.cache_dia) || 0
          }))
          .filter(d => d.data_trabalho !== null) 
        })),
        
        fornecedores: data.fornecedores?.map(f => ({
          ...f,
          fornecedor_id: f.fornecedor_id,
          valor: Number(f.valor) || null,
          item_descricao: f.item_descricao ?? null
        })),
      };
      
      console.log("Payload enviado para API:", apiPayload);

      // Envia para a API
      await onSave(apiPayload);

    } catch (error: any) {
      // Este catch agora pega tanto erros locais (como o .toISOString)
      // quanto erros vindos da API.
      const errorMessage = error.response?.data?.message // Erro da API
                         || error.message // Erro local de JavaScript (ex: .toISOString)
                         || 'Erro ao salvar o orçamento.'; // Erro genérico
      
      console.log("Erro no submit:", errorMessage); // <-- Esta linha agora mostra qualquer erro
      toast.error(errorMessage);
      setApiError(errorMessage);
    }
  };
  // --- (FIM DA CORREÇÃO) ---

  const onValidationErrors = (errors: any) => {
    console.error("======= ERROS DE VALIDAÇÃO DO FORMULÁRIO =======");
    console.log("Erros detalhados:", errors);
    setApiError("Por favor, corrija os erros no formulário.");
    toast.error("Existem erros no formulário.");
  };

  return (
    <form id="evento-form" onSubmit={handleSubmit(handleFormSubmit, onValidationErrors)} className="space-y-6">

      <Tabs defaultValue="orcamento" className="w-full">
        
        <TabsList className="grid w-full grid-cols-1 md:grid-cols-5">
          <TabsTrigger value="orcamento">Orçamento</TabsTrigger>
          <TabsTrigger value="fornecedores" disabled={!showManagementTabs}>Fornecedores</TabsTrigger>
          <TabsTrigger value="promotoras" disabled={!showManagementTabs}>Promotoras</TabsTrigger>
          <TabsTrigger value="formularios" disabled={!showManagementTabs}>Formulários</TabsTrigger>
          <TabsTrigger value="fotos" disabled={!showManagementTabs}>Fotos</TabsTrigger>
        </TabsList>

        {/* --- ABA 1: ORÇAMENTO --- */}
        <TabsContent value="orcamento">
          <OrcamentoTab
            control={control}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
            itemFields={itemFields}
            appendItem={appendItem}
            removeItem={removeItem}
            clientes={clientes}
            usuarios={usuarios}
            clienteComboboxOpen={clienteComboboxOpen}
            setClienteComboboxOpen={setClienteComboboxOpen}
            usuarioComboboxOpen={usuarioComboboxOpen}
            setUsuarioComboboxOpen={setUsuarioComboboxOpen}
            showValoresSection={showValoresSection}
            apiError={apiError}
            watchedClienteId={watchedClienteId}
            setClienteModal={setClienteModal}
          />
        </TabsContent>

        {/* --- ABA 2: FORNECEDORES --- */}
        <TabsContent value="fornecedores">
          <FornecedoresTab
            control={control}
            register={register}
            errors={errors}
            watch={watch}
            fornecedorFields={fornecedorFields}
            appendFornecedor={appendFornecedor}
            removeFornecedor={removeFornecedor}
            allFornecedores={allFornecedores}
            openFornecedorPickers={openFornecedorPickers}
            setOpenFornecedorPickers={setOpenFornecedorPickers}
            setFornecedorModal={setFornecedorModal}
          />
        </TabsContent>

        {/* --- ABA 3: PROMOTORAS --- */}
        <TabsContent value="promotoras">
          <PromotorasTab
            control={control}
            register={register}
            errors={errors}
            watch={watch}
            promotoraFields={promotoraFields}
            appendPromotora={appendPromotora}
            removePromotora={removePromotora}
            allPromotoras={allPromotoras}
            openPromotoraPickers={openPromotoraPickers}
            setOpenPromotoraPickers={setOpenPromotoraPickers}
            setPromotoraModal={setPromotoraModal}
            detalhesPromotoras={initialData?.detalhesPromotoras}
          />
        </TabsContent>

        {/* --- ABA 4: FORMULÁRIOS --- */}
        <TabsContent value="formularios">
          <FormularioTab
            formularios={initialData?.formularios} 
            eventoId={initialData?.id ?? 0}
            onRefresh={onRefresh}
          />
        </TabsContent>

        {/* --- ABA 5: Fotos do evento --- */}
        <TabsContent value="fotos">
          <FotosTab
            // Passa as fotos do evento carregado
            fotos={initialData?.fotos} 
            // Passa o ID do evento (essencial para o modal de upload)
            eventoId={initialData?.id ?? 0}
            // Passa a função de refresh
            onRefresh={onRefresh}
          />
        </TabsContent>

      </Tabs>

      {/* --- Modais --- */}
      {clienteModal.isOpen && (
        <ClienteFormModal
          isOpen={clienteModal.isOpen}
          onClose={() => setClienteModal({ isOpen: false, data: null })}
          onSuccess={handleClienteSuccess}
          clienteToEdit={clienteModal.data}
        />
      )}

      {fornecedorModal.isOpen && (
        <FornecedorFormModal
          isOpen={fornecedorModal.isOpen}
          onClose={() => setFornecedorModal({ isOpen: false, data: null })}
          onSuccess={handleFornecedorSuccess}
          fornecedorToEdit={fornecedorModal.data}
        />
      )}

      {promotoraModal.isOpen && (
        <PromotoraFormModal
          isOpen={promotoraModal.isOpen}
          onClose={() => setPromotoraModal({ isOpen: false, data: null })}
          onSuccess={handlePromotoraSuccess}
          promotoraToEdit={promotoraModal.data}
        />
      )}

    </form>
  );
};

export default EventoForm;