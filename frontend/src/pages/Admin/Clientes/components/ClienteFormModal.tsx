import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  X,
  Search,
  Loader2,
  MapPin,
  Building2,
  User,
  Star,
  Calendar,
  ChevronDown,
  ExternalLink,
  CheckCircle2,
  CalendarClock
} from 'lucide-react';

import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { clienteSchema, type ClienteFormData } from '../../../../schemas/ClienteSchema';
import { createCliente, updateCliente } from '../../../../api/Cliente/ClienteService';
import { buscarCNPJ } from '@/functions/BuscarCnpj';
import { buscarCEP } from '@/functions/buscarCep';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';
import { useNavigate } from 'react-router-dom';
import { ufsBrasil } from '../../../../constants/ufsBrasil';
import { cn } from "@/lib/utils";

interface ClienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clienteToEdit: (ClienteInterface & { avaliacoes?: AvaliacaoInterface[], eventos?: EventoAssociadoInterface[] }) | null;
}

// --- Funções de Máscara ---
const formatCNPJ = (value: string) => value.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
const formatCPF = (value: string) => value.replace(/\D/g, '').replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2').replace(/(-\d{2})\d+?$/, '$1');
const formatPhone = (value: string) => value.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1');
const formatCEP = (value: string) => value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').replace(/(-\d{3})\d+?$/, '$1');

const ClienteFormModal = ({ isOpen, onClose, onSuccess, clienteToEdit }: ClienteFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [isConsultingCnpj, setIsConsultingCnpj] = useState(false);
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);
  const navigate = useNavigate();

  const isEditing = !!clienteToEdit;

  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-3 md:py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all disabled:bg-gray-100 disabled:text-gray-500 placeholder:text-gray-400";
  const labelClass = "block text-[11px] md:text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide truncate";
  const selectWrapperClass = "relative w-full";
  const selectArrowClass = "absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch, setValue, control } = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema),
    mode: 'onBlur',
  });

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  useEffect(() => {
    if (isEditing && clienteToEdit) {
      setEventos(clienteToEdit.eventos || []);
      reset({
        ...clienteToEdit,
        cnpj: formatCNPJ(clienteToEdit.cnpj || ''),
        telefone_empresa: formatPhone(clienteToEdit.telefone_empresa || ''),
        endereco: {
          ...(clienteToEdit.endereco || {}),
          cep: formatCEP(clienteToEdit.endereco?.cep || '')
        },
        representante: clienteToEdit.representante || '',
        cpf_representante: formatCPF(clienteToEdit.cpf_representante || ''),
        telefone_representante: formatPhone(clienteToEdit.telefone_representante || ''),
      });
    } else {
      setEventos([]);
      reset({
        nome_fantasia: '', razao_social: '', cnpj: '', telefone_empresa: '',
        inscricao_estadual: '', inscricao_municipal: '',
        representante: '', cpf_representante: '', telefone_representante: '',
        endereco: { logradouro: '', numero: '', complemento: '', bairro: '', cep: '', cidade: '', estado: '' }
      });
    }
  }, [isOpen, isEditing, clienteToEdit, reset]);

  const onSubmit = async (data: any) => {
    setApiError(null);
    const cleanData = {
      ...data,
      cnpj: data.cnpj.replace(/\D/g, ''),
      cpf_representante: data.cpf_representante ? data.cpf_representante.replace(/\D/g, '') : '',
      endereco: {
        ...data.endereco,
        cep: data.endereco.cep.replace(/\D/g, '')
      }
    };

    try {
      if (isEditing) {
        await updateCliente(clienteToEdit!.id, cleanData);
        toast.success('Cliente atualizado com sucesso.');
      } else {
        await createCliente(cleanData);
        toast.success('Cliente criado com sucesso.');
      }
      onSuccess();
    } catch (error: any) {
      const errorMessage = error.response?.data?.errors?.body || 'Erro ao salvar cliente.';
      setApiError(errorMessage);
      toast.error('Erro ao salvar', { description: errorMessage });
    }
  };

  const handleConsultaCnpj = async (cnpjValue?: string) => {
    const cnpj = cnpjValue || watch('cnpj');
    const cleanCnpj = cnpj?.replace(/\D/g, '');

    if (!cleanCnpj || cleanCnpj.length !== 14) {
      toast.warning('CNPJ Inválido', { description: 'Digite os 14 números do CNPJ.' });
      return;
    }

    setIsConsultingCnpj(true);
    setApiError(null);

    try {
      const data = await buscarCNPJ(cleanCnpj);
      setValue('razao_social', data.razao_social, { shouldValidate: true });
      setValue('nome_fantasia', data.nome_fantasia || data.razao_social, { shouldValidate: true });

      const telefone1 = (data as any).telefone1 || '';
      const tel = data.ddd_telefone_1 ? `${data.ddd_telefone_1}${telefone1}` : '';
      setValue('telefone_empresa', formatPhone(tel), { shouldValidate: true });

      const logradouroCompleto = data.descricao_tipo_de_logradouro ? `${data.descricao_tipo_de_logradouro} ${data.logradouro}` : data.logradouro;
      setValue('endereco.logradouro', logradouroCompleto, { shouldValidate: true });
      setValue('endereco.numero', data.numero === 'S/N' ? '' : data.numero, { shouldValidate: true });
      setValue('endereco.complemento', data.complemento, { shouldValidate: true });
      setValue('endereco.bairro', data.bairro, { shouldValidate: true });
      setValue('endereco.cep', formatCEP(data.cep), { shouldValidate: true });
      setValue('endereco.cidade', data.municipio, { shouldValidate: true });
      setValue('endereco.estado', data.uf, { shouldValidate: true });
      toast.success('Dados carregados via Receita.');
    } catch (error: any) {
      toast.error('Erro na consulta CNPJ', { description: error.message });
    } finally {
      setIsConsultingCnpj(false);
    }
  };

  const handleConsultaCep = async (cepValue?: string) => {
    const cep = cepValue || watch('endereco.cep');
    const cleanCep = cep?.replace(/\D/g, '');

    if (!cleanCep || cleanCep.length !== 8) {
      toast.warning('CEP Inválido', { description: 'O CEP deve conter 8 dígitos.' });
      return;
    }

    setIsConsultingCep(true);
    setApiError(null);
    try {
      const data = await buscarCEP(cleanCep);
      setValue('endereco.logradouro', data.street, { shouldValidate: true });
      setValue('endereco.bairro', data.neighborhood, { shouldValidate: true });
      setValue('endereco.cidade', data.city, { shouldValidate: true });
      setValue('endereco.estado', data.state as any, { shouldValidate: true });
      toast.success('Endereço encontrado.');
    } catch (error: any) {
      toast.error('Erro no CEP', { description: error.message });
    } finally {
      setIsConsultingCep(false);
    }
  };

  const handleVerEvento = (eventoId: number) => {
    navigate(`/eventos/${eventoId}/editar`);
  };

  const avaliacoes = clienteToEdit?.avaliacoes || [];
  let mediaNotas: number | null = null;
  if (isEditing && avaliacoes.length > 0) {
    const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
    mediaNotas = parseFloat((totalNotas / avaliacoes.length).toFixed(1));
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">

      <div className="relative bg-white w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-5xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">

        {/* HEADER */}
        <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-50 border border-gray-100 text-[#e30613] rounded-xl flex items-center justify-center shrink-0">
              <User size={20} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-gray-800 leading-tight">
                {isEditing ? 'Editar Cliente' : 'Novo Cliente'}
              </h2>
              <p className="text-xs text-gray-500 hidden sm:block">Preencha as informações cadastrais da empresa.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* FORMULÁRIO SCROLLÁVEL */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">

          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 md:space-y-8 bg-gray-50/30">

            {/* SEÇÃO 1: EMPRESA */}
            <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                <Building2 size={16} className="text-[#e30613]" /> Dados da Empresa
              </h3>

              <div className="grid grid-cols-12 gap-3 md:gap-5">
                <div className="col-span-12 md:col-span-6 relative">
                  <label htmlFor="cnpj" className={labelClass}>CNPJ *</label>
                  <div className="flex gap-2">
                    <Controller
                      name="cnpj"
                      control={control}
                      render={({ field }) => (
                        <input
                          {...field}
                          id="cnpj"
                          placeholder="00.000.000/0000-00"
                          maxLength={18}
                          value={field.value || ''}
                          className={inputClass}
                          onChange={(e) => {
                            const formatted = formatCNPJ(e.target.value);
                            field.onChange(formatted);
                          }}
                        />
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => handleConsultaCnpj()}
                      disabled={isConsultingCnpj || isSubmitting}
                      className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-600 rounded-lg px-4 flex items-center justify-center transition-colors disabled:opacity-50 shrink-0"
                      title="Consultar na Receita"
                    >
                      {isConsultingCnpj ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
                    </button>
                  </div>
                  {errors.cnpj && <p className="mt-1 text-xs text-red-600 font-medium">{errors.cnpj.message}</p>}
                </div>

                <div className="col-span-12 md:col-span-6">
                  <label htmlFor="nome_fantasia" className={labelClass}>Nome Fantasia *</label>
                  <input id="nome_fantasia" {...register('nome_fantasia')} className={inputClass} />
                  {errors.nome_fantasia && <p className="mt-1 text-xs text-red-600">{errors.nome_fantasia.message}</p>}
                </div>

                <div className="col-span-12 md:col-span-6">
                  <label htmlFor="razao_social" className={labelClass}>Razão Social</label>
                  <input id="razao_social" {...register('razao_social')} className={inputClass} />
                </div>

                <div className="col-span-12 md:col-span-6">
                  <label htmlFor="telefone_empresa" className={labelClass}>Telefone da Empresa *</label>
                  <Controller
                    name="telefone_empresa"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        id="telefone_empresa"
                        placeholder="(00) 00000-0000"
                        maxLength={15}
                        value={field.value || ''}
                        className={inputClass}
                        onChange={(e) => field.onChange(formatPhone(e.target.value))}
                      />
                    )}
                  />
                  {errors.telefone_empresa && <p className="mt-1 text-xs text-red-600">{errors.telefone_empresa.message}</p>}
                </div>

                <div className="col-span-6">
                  <label htmlFor="inscricao_estadual" className={labelClass}>Inscr. Estadual</label>
                  <input id="inscricao_estadual" {...register('inscricao_estadual')} className={inputClass} />
                </div>

                <div className="col-span-6">
                  <label htmlFor="inscricao_municipal" className={labelClass}>Inscr. Municipal</label>
                  <input id="inscricao_municipal" {...register('inscricao_municipal')} className={inputClass} />
                </div>
              </div>
            </section>

            {/* SEÇÃO 2: REPRESENTANTE */}
            <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                <User size={16} className="text-[#e30613]" /> Representante
              </h3>
              <div className="grid grid-cols-12 gap-3 md:gap-5">
                <div className="col-span-12 md:col-span-4">
                  <label htmlFor="representante" className={labelClass}>Nome</label>
                  <input id="representante" {...register('representante')} className={inputClass} />
                </div>

                <div className="col-span-6 md:col-span-4">
                  <label htmlFor="cpf_representante" className={labelClass}>CPF</label>
                  <Controller
                    name="cpf_representante"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        id="cpf_representante"
                        placeholder="000.000.000-00"
                        maxLength={14}
                        value={field.value || ''}
                        className={inputClass}
                        onChange={(e) => field.onChange(formatCPF(e.target.value))}
                      />
                    )}
                  />
                </div>
                <div className="col-span-6 md:col-span-4">
                  <label htmlFor="telefone_representante" className={labelClass}>Celular</label>
                  <Controller
                    name="telefone_representante"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        id="telefone_representante"
                        placeholder="(00) 00000-0000"
                        maxLength={15}
                        value={field.value || ''}
                        className={inputClass}
                        onChange={(e) => field.onChange(formatPhone(e.target.value))}
                      />
                    )}
                  />
                </div>
              </div>
            </section>

            {/* SEÇÃO 3: ENDEREÇO */}
            <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                <MapPin size={16} className="text-[#e30613]" /> Endereço
              </h3>
              <div className="grid grid-cols-12 gap-3 md:gap-5">
                <div className="col-span-12 md:col-span-3">
                  <label htmlFor="endereco.cep" className={labelClass}>CEP</label>
                  <div className="relative">
                    <Controller
                      name="endereco.cep"
                      control={control}
                      render={({ field }) => (
                        <input
                          {...field}
                          id="endereco.cep"
                          placeholder="00000-000"
                          maxLength={9}
                          value={field.value || ''}
                          className={cn(inputClass, "pr-8")}
                          onChange={(e) => {
                            const val = formatCEP(e.target.value);
                            field.onChange(val);
                            if (val.replace(/\D/g, '').length === 8) {
                              handleConsultaCep(val);
                            }
                          }}
                        />
                      )}
                    />
                    {isConsultingCep && <div className="absolute right-3 top-1/2 -translate-y-1/2"><Loader2 size={16} className="animate-spin text-gray-400" /></div>}
                  </div>
                  {errors.endereco?.cep && <p className="mt-1 text-xs text-red-600">{errors.endereco.cep.message}</p>}
                </div>

                <div className="col-span-12 md:col-span-6">
                  <label htmlFor="endereco.logradouro" className={labelClass}>Logradouro</label>
                  <input id="endereco.logradouro" {...register('endereco.logradouro')} className={inputClass} />
                </div>

                <div className="col-span-4 md:col-span-3">
                  <label htmlFor="endereco.numero" className={labelClass}>Número</label>
                  <input id="endereco.numero" {...register('endereco.numero')} className={inputClass} />
                </div>

                <div className="col-span-8 md:col-span-3">
                  <label htmlFor="endereco.complemento" className={labelClass}>Complemento</label>
                  <input id="endereco.complemento" {...register('endereco.complemento')} className={inputClass} />
                </div>

                <div className="col-span-12 md:col-span-3">
                  <label htmlFor="endereco.bairro" className={labelClass}>Bairro</label>
                  <input id="endereco.bairro" {...register('endereco.bairro')} className={inputClass} />
                </div>

                <div className="col-span-8 md:col-span-3">
                  <label htmlFor="endereco.cidade" className={labelClass}>Cidade *</label>
                  <input id="endereco.cidade" {...register('endereco.cidade')} className={inputClass} />
                  {errors.endereco?.cidade && <p className="mt-1 text-xs text-red-600">{errors.endereco.cidade.message}</p>}
                </div>

                <div className="col-span-4 md:col-span-3">
                  <label htmlFor="endereco.estado" className={labelClass}>UF *</label>
                  <div className={selectWrapperClass}>
                    <select
                      id="endereco.estado"
                      {...register('endereco.estado')}
                      className={cn(inputClass, "appearance-none cursor-pointer")}
                    >
                      <option value="">...</option>
                      {ufsBrasil.map((uf) => (
                        <option key={uf.sigla} value={uf.sigla}>{uf.sigla}</option>
                      ))}
                    </select>
                    <ChevronDown className={selectArrowClass} />
                  </div>
                  {errors.endereco?.estado && <p className="mt-1 text-xs text-red-600">{errors.endereco.estado.message}</p>}
                </div>
              </div>
            </section>

            {/* SEÇÃO 4: AVALIAÇÕES & HISTÓRICO (Apenas Edição) */}
            {isEditing && (
              <>
                <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                    <Star size={16} className="text-[#e30613]" /> Histórico de Avaliações
                  </h3>

                  {avaliacoes.length > 0 && mediaNotas ? (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                      <div className="p-4 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-500 uppercase font-bold">Média Geral</p>
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-gray-900">{mediaNotas.toString().replace('.', ',')}</span>
                            <div className="flex gap-0.5 text-yellow-400">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} size={14} fill={i < Math.round(mediaNotas!) ? "currentColor" : "none"} stroke="currentColor" />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-gray-500 bg-white px-2 py-1 rounded border">
                          {avaliacoes.length} avaliações
                        </span>
                      </div>
                      <div className="max-h-60 overflow-y-auto p-4 space-y-3">
                        {avaliacoes.map((av) => (
                          <div key={av.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100 text-sm">
                            <div className="flex justify-between items-start mb-1">
                              <div className="flex text-yellow-500 gap-0.5">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} size={12} fill={i < av.nota ? "currentColor" : "none"} />
                                ))}
                              </div>
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Calendar size={10} />
                                {format(new Date(av.data_avaliacao), 'dd/MM/yyyy')}
                              </span>
                            </div>
                            <p className="text-gray-700 italic">"{av.comentario || 'Sem comentário.'}"</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-500 text-sm">
                      Nenhuma avaliação registrada.
                    </div>
                  )}
                </section>

                {/* --- AQUI ESTÁ A SEÇÃO DE HISTÓRICO DE EVENTOS COM LAYOUT EM CARD ROW --- */}
                <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                    <CalendarClock size={16} className="text-[#e30613]" /> Histórico de Eventos
                  </h3>

                  {eventos.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {eventos.map((evt) => (
                        <div
                          key={evt.id}
                          className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm hover:border-[#e30613]/30 transition-all group"
                        >
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                                #{evt.codigo}
                              </span>
                              <span className="text-sm font-bold text-gray-800">
                                {evt.tipo_evento?.nome || 'Evento'}
                              </span>
                            </div>
                            <div className='flex gap-2'>
                              <span className='text-xs text-gray-500 mt-0.5'>
                                Valor do Evento:
                              </span>
                              <span className="text-xs text-gray-500 mt-0.5 font-bold">
                                R$ {evt.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleVerEvento(evt.id)}
                            className="text-[#e30613] bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors focus:ring-2 focus:ring-red-200"
                            title="Ver Evento"
                          >
                            <ExternalLink size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-500 text-sm">
                      Nenhum evento vinculado a este cliente.
                    </div>
                  )}
                </section>
              </>
            )}

            {apiError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">
                {apiError}
              </div>
            )}
          </div>

          {/* FOOTER FIXO (Responsivo: Botões lado a lado) */}
          <div className="p-4 md:p-6 bg-white border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg bg-[#e30613] text-white font-medium hover:bg-[#c90511] shadow-lg shadow-red-100 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
              <span className="sm:hidden">Salvar</span>
              <span className="hidden sm:inline">Salvar Cliente</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default ClienteFormModal;