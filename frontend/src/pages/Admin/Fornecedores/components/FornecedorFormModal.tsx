import { useEffect, useState, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { 
  X, 
  Search, 
  Loader2, 
  MapPin, 
  Building2, 
  User, 
  Star, 
  ChevronDown, 
  ExternalLink,
  CheckCircle2,
  Plus
} from 'lucide-react';

import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface';
import { fornecedorSchema, type FornecedorFormData } from '../../../../schemas/FornecedorSchema';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';

import { createFornecedor, updateFornecedor } from '../../../../api/Fornecedor/FornecedorService';
import { getCategorias, type CategoriaFornecedor } from '../../../../api/Fornecedor/CategoriaService';
import { buscarCNPJ } from '@/functions/BuscarCnpj';
import { buscarCEP } from '@/functions/buscarCep';
import { ufsBrasil } from '../../../../constants/ufsBrasil';
import { cn } from "@/lib/utils";

import CategoriaManagerModal from './CategoriaManagerModal';

interface FornecedorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  fornecedorToEdit: (FornecedorInterface & { avaliacoes?: AvaliacaoInterface[], eventos?: EventoAssociadoInterface[] }) | null;
}

// Helpers de Máscara
const formatCNPJ = (v: string) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
const formatPhone = (v: string) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1');
const formatCEP = (v: string) => v.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').replace(/(-\d{3})\d+?$/, '$1');

const FornecedorFormModal = ({ isOpen, onClose, onSuccess, fornecedorToEdit }: FornecedorFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCnpj, setIsConsultingCnpj] = useState(false);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);
  
  // Categorias
  const [categorias, setCategorias] = useState<CategoriaFornecedor[]>([]);
  const [isCategoriaModalOpen, setIsCategoriaModalOpen] = useState(false);
  const [isLoadingCategorias, setIsLoadingCategorias] = useState(false);

  const navigate = useNavigate();
  const isEditing = !!fornecedorToEdit;

  // Estilos Comuns
  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-3 md:py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all disabled:bg-gray-100 disabled:text-gray-500 placeholder:text-gray-400";
  const labelClass = "block text-[11px] md:text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide truncate";
  const selectWrapperClass = "relative w-full";
  const selectArrowClass = "absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch, setValue, control } = useForm<FornecedorFormData>({
    resolver: zodResolver(fornecedorSchema),
    mode: 'onBlur',
  });

  // Effects
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const loadCategorias = useCallback(async () => {
    setIsLoadingCategorias(true);
    try {
      const data = await getCategorias();
      setCategorias(data);
    } catch { toast.error("Erro ao carregar categorias."); }
    finally { setIsLoadingCategorias(false); }
  }, []);

  useEffect(() => {
    if (isOpen) loadCategorias();
  }, [isOpen, loadCategorias]);

  useEffect(() => {
    if (isEditing && fornecedorToEdit) {
      setEventos(fornecedorToEdit.eventos || []);
      reset({
        ...fornecedorToEdit,
        cnpj: formatCNPJ(fornecedorToEdit.cnpj || ''),
        telefone: formatPhone(fornecedorToEdit.telefone || ''),
        categoriaFornecedor_id: fornecedorToEdit.categoriaFornecedor_id,
        endereco: {
          ...fornecedorToEdit.endereco,
          cep: formatCEP(fornecedorToEdit.endereco?.cep || ''),
          estado: fornecedorToEdit.endereco?.estado,
        }
      });
    } else {
      setEventos([]);
      reset({
        nome: '', cnpj: '', telefone: '', categoriaFornecedor_id: null,
        endereco: { logradouro: '', numero: '', complemento: '', bairro: '', cep: '', cidade: '', estado: '' }
      });
    }
  }, [isOpen, isEditing, fornecedorToEdit, reset]);

  const onSubmit = async (data: any) => {
    setApiError(null);
    const cleanData = {
        ...data,
        cnpj: data.cnpj.replace(/\D/g, ''),
        telefone: data.telefone.replace(/\D/g, ''),
        endereco: { ...data.endereco, cep: data.endereco.cep.replace(/\D/g, '') }
    };

    try {
      if (isEditing) {
        await updateFornecedor(fornecedorToEdit!.id, cleanData);
        toast.success('Fornecedor atualizado!');
      } else {
        await createFornecedor(cleanData);
        toast.success('Fornecedor criado!');
      }
      onSuccess();
    } catch (error: any) {
      setApiError(error.response?.data?.message || 'Erro ao salvar.');
    }
  };

  const handleConsultaCnpj = async (cnpjValue?: string) => {
    const cnpj = cnpjValue || watch('cnpj');
    if (!cnpj || cnpj.length < 14) return toast.warning("CNPJ incompleto.");
    
    setIsConsultingCnpj(true);
    try {
      const data = await buscarCNPJ(cnpj.replace(/\D/g, ''));
      setValue('nome', data.razao_social, { shouldValidate: true });
      
      if(data.ddd_telefone_1) {
        const telefoneCompleto = data.ddd_telefone_1 + ((data as any).telefone1 || '');
        setValue('telefone', formatPhone(telefoneCompleto), { shouldValidate: true });
      }
      
      setValue('endereco.logradouro', data.logradouro, { shouldValidate: true });
      setValue('endereco.numero', data.numero === 'S/N' ? '' : data.numero, { shouldValidate: true });
      setValue('endereco.complemento', data.complemento, { shouldValidate: true });
      setValue('endereco.bairro', data.bairro, { shouldValidate: true });
      setValue('endereco.cep', formatCEP(data.cep), { shouldValidate: true });
      setValue('endereco.cidade', data.municipio, { shouldValidate: true });
      setValue('endereco.estado', data.uf, { shouldValidate: true });
      toast.success("Dados carregados!");
    } catch (e: any) { toast.error("Erro ao consultar CNPJ."); }
    finally { setIsConsultingCnpj(false); }
  };

  const handleConsultaCep = async (cepValue?: string) => {
    const cep = cepValue || watch('endereco.cep');
    if (!cep || cep.replace(/\D/g, '').length < 8) return;
    
    setIsConsultingCep(true);
    try {
      const data = await buscarCEP(cep.replace(/\D/g, ''));
      setValue('endereco.logradouro', data.street);
      setValue('endereco.bairro', data.neighborhood);
      setValue('endereco.cidade', data.city);
      setValue('endereco.estado', data.state as any);
      toast.success("Endereço encontrado!");
    } catch { toast.error("CEP não encontrado."); }
    finally { setIsConsultingCep(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
      
      <div className="relative bg-white w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-5xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-50 border border-gray-100 text-[#e30613] rounded-xl flex items-center justify-center shrink-0">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-gray-800 leading-tight">
                {isEditing ? 'Editar Fornecedor' : 'Novo Fornecedor'}
              </h2>
              <p className="text-xs text-gray-500 hidden sm:block">Preencha os dados cadastrais e categoria.</p>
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

        {/* FORM */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-gray-50/30">
            
            {/* 1. DADOS GERAIS */}
            <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
               <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                  <User size={16} className="text-[#e30613]" /> Dados Gerais
               </h3>
               <div className="grid grid-cols-12 gap-3 md:gap-5">
                  <div className="col-span-12 md:col-span-6 relative">
                      <label className={labelClass}>CNPJ *</label>
                      <div className="flex gap-2">
                          <Controller name="cnpj" control={control} render={({ field }) => (
                              <input 
                                  {...field} 
                                  value={field.value || ''} 
                                  className={inputClass} 
                                  placeholder="00.000.000/0000-00" 
                                  maxLength={18} 
                                  onChange={e => {
                                      const v = formatCNPJ(e.target.value);
                                      field.onChange(v);
                                      // AUTO-SEARCH CNPJ
                                      if (v.replace(/\D/g, '').length === 14) {
                                          handleConsultaCnpj(v);
                                      }
                                  }}
                              />
                          )} />
                          <button type="button" onClick={() => handleConsultaCnpj()} disabled={isConsultingCnpj} className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-600 rounded-lg px-4 flex items-center justify-center transition-colors disabled:opacity-50 shrink-0">
                              {isConsultingCnpj ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
                          </button>
                      </div>
                      {errors.cnpj && <p className="text-red-500 text-xs mt-1">{errors.cnpj.message}</p>}
                  </div>

                  <div className="col-span-12 md:col-span-6">
                      <label className={labelClass}>Razão Social / Nome *</label>
                      <input {...register('nome')} className={inputClass} />
                      {errors.nome && <p className="text-red-500 text-xs mt-1">{errors.nome.message}</p>}
                  </div>

                  <div className="col-span-12 md:col-span-6">
                      <label className={labelClass}>Telefone</label>
                      <Controller name="telefone" control={control} render={({ field }) => (
                          <input 
                              {...field} 
                              value={field.value || ''} 
                              className={inputClass} 
                              placeholder="(00) 00000-0000" 
                              maxLength={15} 
                              onChange={e => field.onChange(formatPhone(e.target.value))} 
                          />
                      )} />
                  </div>

                  <div className="col-span-12 md:col-span-6">
                      <label className={labelClass}>Categoria</label>
                      <div className="flex gap-2">
                          <div className={selectWrapperClass}>
                              <Controller name="categoriaFornecedor_id" control={control} render={({ field }) => (
                                  <select 
                                    value={field.value ?? ''} 
                                    onChange={e => field.onChange(e.target.value ? Number(e.target.value) : null)} 
                                    className={cn(inputClass, "appearance-none cursor-pointer")}
                                    disabled={isLoadingCategorias}
                                  >
                                      <option value="">Selecione...</option>
                                      {categorias.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                                  </select>
                              )} />
                              <ChevronDown className={selectArrowClass} />
                          </div>
                          <button type="button" onClick={() => setIsCategoriaModalOpen(true)} className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-600 rounded-lg px-3 flex items-center justify-center transition-colors" title="Gerenciar Categorias">
                              <Plus size={18} />
                          </button>
                      </div>
                  </div>
               </div>
            </section>

            {/* 2. ENDEREÇO */}
            <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
               <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                  <MapPin size={16} className="text-[#e30613]" /> Endereço
               </h3>
               <div className="grid grid-cols-12 gap-3 md:gap-5">
                  <div className="col-span-12 md:col-span-3 relative">
                      <label className={labelClass}>CEP</label>
                      <div className="relative">
                        <Controller name="endereco.cep" control={control} render={({ field }) => (
                            <input 
                                {...field} 
                                value={field.value || ''}
                                className={cn(inputClass, "pr-8")} 
                                placeholder="00000-000" 
                                maxLength={9} 
                                onChange={e => {
                                    const v = formatCEP(e.target.value);
                                    field.onChange(v);
                                    if(v.replace(/\D/g, '').length === 8) handleConsultaCep(v);
                                }} 
                            />
                        )} />
                        {isConsultingCep && <Loader2 size={14} className="animate-spin absolute right-3 top-3 text-gray-400" />}
                      </div>
                  </div>
                  <div className="col-span-12 md:col-span-6"><label className={labelClass}>Logradouro</label><input {...register('endereco.logradouro')} className={inputClass} /></div>
                  <div className="col-span-4 md:col-span-3"><label className={labelClass}>Número</label><input {...register('endereco.numero')} className={inputClass} /></div>
                  <div className="col-span-8 md:col-span-4"><label className={labelClass}>Bairro</label><input {...register('endereco.bairro')} className={inputClass} /></div>
                  <div className="col-span-8 md:col-span-4"><label className={labelClass}>Cidade</label><input {...register('endereco.cidade')} className={inputClass} /></div>
                  <div className="col-span-4 md:col-span-4">
                      <label className={labelClass}>UF</label>
                      <div className={selectWrapperClass}>
                          <select {...register('endereco.estado')} className={cn(inputClass, "appearance-none cursor-pointer")}>
                              <option value="">...</option>
                              {ufsBrasil.map(uf => <option key={uf.sigla} value={uf.sigla}>{uf.sigla}</option>)}
                          </select>
                          <ChevronDown className={selectArrowClass} />
                      </div>
                  </div>
               </div>
            </section>

            {/* 3. AVALIAÇÕES (Somente Leitura) */}
            {isEditing && (
                <section className="bg-white md:bg-transparent p-4 md:p-0 rounded-xl md:rounded-none shadow-sm md:shadow-none border md:border-none border-gray-100">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200">
                        <Star size={16} className="text-[#e30613]" /> Histórico
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Eventos */}
                        <div className="bg-white border border-gray-200 rounded-lg p-3 max-h-48 overflow-y-auto">
                            <h4 className="text-xs font-bold text-gray-500 mb-2">EVENTOS VINCULADOS</h4>
                            {eventos.length > 0 ? (
                                <ul className="space-y-2">
                                    {eventos.map(ev => (
                                        <li key={ev.id} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded border border-gray-100">
                                            <span className="font-mono text-gray-600">#{ev.codigo}</span>
                                            <button type="button" onClick={() => navigate(`/eventos/${ev.id}/editar`)} className="text-[#e30613] hover:underline text-xs"><ExternalLink size={12} /></button>
                                        </li>
                                    ))}
                                </ul>
                            ) : <p className="text-xs text-gray-400 italic">Nenhum evento.</p>}
                        </div>
                    </div>
                </section>
            )}

            {apiError && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">{apiError}</div>}
          </div>

          {/* FOOTER */}
          <div className="p-4 md:p-6 bg-white border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors">Cancelar</button>
            <button type="submit" disabled={isSubmitting} className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg bg-[#e30613] text-white font-medium hover:bg-[#c90511] shadow-lg shadow-red-100 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95">
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
              <span className="sm:hidden">Salvar</span>
              <span className="hidden sm:inline">Salvar Dados</span>
            </button>
          </div>
        </form>
      </div>

      <CategoriaManagerModal 
        isOpen={isCategoriaModalOpen} 
        onClose={() => setIsCategoriaModalOpen(false)} 
        onRefresh={loadCategorias} 
      />
    </div>
  );
};

export default FornecedorFormModal;