// src/pages/Promotora/Diaria/PromotoraDiariaDetalhePage.tsx

import { useState, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';

// --- Serviços de API ---
import { 
  createAjuste, 
  getAjustesByDia, 
  deleteAjuste 
} from '@/api/AjusteDiaria/AjusteDiariaService'; 
import { submitRespostasFormulario } from '@/api/Formulario/respostaFormularioService'; 

// --- Schemas Zod ---
import { ajusteDiariaSchema, type AjusteDiariaFormData } from '@/schemas/AjusteDiariaSchema'; 

// --- Componentes da UI ---
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Input } from '@/components/ui/Input'; //
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label'; // (Ainda é necessário para a Textarea)
import { ArrowLeft, DollarSign, FileText, Trash2, Plus } from 'lucide-react';

// --- Tipos e Enums ---
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum'; 
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum'; 

// --- Interfaces Locais (Recebidas via location.state) ---
interface DiaTrabalho {
  id: number;
  data_trabalho: string;
}

interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}

interface EventoInfo {
  id: number;
  cliente_nome: string;
}

// ===============================================
// --- COMPONENTE DE FORMULÁRIO DE GASTOS (TAREFA 3) ---
// ===============================================
interface AjusteFormProps {
  diaTrabalhoId: number;
  onAjusteSubmit: () => void; 
}

const AjusteDiariaForm: React.FC<AjusteFormProps> = ({ diaTrabalhoId, onAjusteSubmit }) => {
  // ================== CORREÇÃO 1 (useForm) ==================
  // Removemos o tipo genérico '<AjusteDiariaFormData>'
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm({
    resolver: zodResolver(ajusteDiariaSchema),
    // Usamos 'undefined' para o valor; o Zod irá coagir para número
    defaultValues: {
      tipo: AjusteDiariaTipoEnum.GASTO_EXTRA,
      descricao: "",
      valor: undefined 
    }
  });
  // ==========================================================

  // ================== CORREÇÃO 1 (onSubmit) ==================
  // Tipamos 'data' manualmente aqui. O Zod garante que 'data'
  // terá o formato correto (com 'valor' sendo um número).
  const onSubmit = async (data: AjusteDiariaFormData) => {
  // ==========================================================
    try {
      await createAjuste(diaTrabalhoId, data);
      toast.success("Gasto/Ajuste lançado com sucesso!");
      reset();
      onAjusteSubmit(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao salvar ajuste.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 bg-gray-50 rounded-lg border">
      <h3 className="text-lg font-semibold">Lançar Novo Ajuste</h3>
      
      <Controller
        name="tipo"
        control={control}
        render={({ field }) => (
          <Select onValueChange={field.onChange} defaultValue={field.value}>
            <SelectTrigger>
              <SelectValue placeholder="Tipo de ajuste" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AjusteDiariaTipoEnum.GASTO_EXTRA}>Gasto Extra (Ex: Uber, Almoço)</SelectItem>
              <SelectItem value={AjusteDiariaTipoEnum.DESCONTO}>Desconto (Ex: Atraso)</SelectItem>
            </SelectContent>
          </Select>
        )}
      />
      
      {/* ================== CORREÇÃO 2 (Input) ================== */}
      {/* Removemos o <Label> e passamos a prop 'label' diretamente 
          para o componente Input, como ele espera */}
      <Input
        label="Descrição"
        placeholder="Ex: Almoço"
        error={errors.descricao?.message}
        {...register('descricao')}
      />

      <Input
        label="Valor (R$)"
        type="number"
        step="0.01"
        placeholder="15.50"
        error={errors.valor?.message}
        {...register('valor')}
      />
      {/* ======================================================== */}
      
      <LoadingButton
        type="submit"
        isLoading={isSubmitting}
        className="w-full"
      >
        <Plus className="w-4 h-4 mr-2" />
        Adicionar Lançamento
      </LoadingButton>
    </form>
  );
};


// ===============================================
// --- COMPONENTE PRINCIPAL DA PÁGINA ---
// ===============================================

const PromotoraDiariaDetalhePage = () => {
  const { diariaId } = useParams<{ diariaId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const { diaria, formularios, eventoInfo } = (location.state || {}) as {
    diaria: DiaTrabalho;
    formularios: FormularioComCampos[];
    eventoInfo: EventoInfo;
  };
  
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(true);
  
  const { control, handleSubmit, formState: { isSubmitting: isSubmittingForm } } = useForm();
  
  // Efeito para navegar de volta se os dados não existirem
  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Erro ao carregar dados da diária. Por favor, volte ao evento e tente novamente.");
      navigate(eventoInfo?.id ? `/promotora/eventos/${eventoInfo.id}` : '/promotora/dashboard');
    }
  }, [diaria, formularios, eventoInfo, navigate]);

  // Efeito para buscar os ajustes da diária
  const fetchAjustes = async () => {
    if (!diariaId) return;
    try {
      setIsLoadingAjustes(true);
      const data = await getAjustesByDia(Number(diariaId));
      setAjustes(data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao buscar lançamentos.");
    } finally {
      setIsLoadingAjustes(false);
    }
  };
  
  useEffect(() => {
    if (diariaId) { // Só busca se o ID da diária estiver presente
      fetchAjustes();
    }
  }, [diariaId]);

  // Handler para TAREFA 2: Enviar Formulários
  const onFormularioSubmit = async (data: any) => {
    if (!diariaId) return;
    
    const respostasPayload = Object.keys(data).map(key => {
      const id = parseInt(key.replace('campo_', ''));
      return {
        campo_id: id,
        resposta: data[key]
      };
    });

    try {
      await submitRespostasFormulario({
        dia_trabalho_id: Number(diariaId),
        respostas: respostasPayload
      });
      toast.success("Formulário(s) enviados com sucesso!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao enviar respostas.");
    }
  };
  
  // Handler para TAREFA 3: Deletar Ajuste
  const handleAjusteDelete = async (ajusteId: number) => {
    if (!confirm("Tem certeza que deseja excluir este lançamento?")) return;
    
    try {
      await deleteAjuste(ajusteId);
      toast.success("Lançamento excluído.");
      fetchAjustes(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao excluir lançamento.");
    }
  };
  
  // Estado de carregamento se F5 (dados não vieram do state)
  if (!diaria) {
    return <div className="p-8 text-center">Carregando...</div>; 
  }
  
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <title>{`Diária: ${diaria.data_trabalho}`}</title>
      
      {/* --- CABEÇALHO DA PÁGINA --- */}
      <div className="mb-6 flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link to={`/promotora/eventos/${eventoInfo.id}`}>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Diária: {new Date(diaria.data_trabalho + 'T00:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
          </h1>
          <p className="text-md text-gray-600">
            {eventoInfo.cliente_nome}
          </p>
        </div>
      </div>
      
      {/* --- SEÇÃO TAREFA 2: FORMULÁRIOS --- */}
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 mb-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center">
          <FileText className="w-5 h-5 mr-2 text-blue-600" />
          Formulários do Dia
        </h2>
        
        {formularios.length > 0 ? (
          <form onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6">
            {formularios.map(form => (
              <div key={form.id} className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">{form.titulo}</h3>
                {form.campos.map(campo => (
                  <Controller
                    key={campo.id}
                    name={`campo_${campo.id}`}
                    control={control}
                    defaultValue=""
                    render={({ field }) => (
                      <div>
                        {/* ================== CORREÇÃO 2 (Input Dinâmico) ================== */}
                        {/* O erro (Ln 286) mostra que este Input 
                            também é o seu componente personalizado */}
                        
                        {/* Se for 'texto', usamos <Textarea> (que NÃO tem label)
                            Então mantemos o <Label> separado */}
                        {campo.tipo_campo === TipoCampoEnum.Texto && (
                          <div className="space-y-2">
                            <Label htmlFor={field.name}>
                              {`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                            </Label>
                            <Textarea id={field.name} {...field} />
                          </div>
                        )}
                        
                        {/* Se for 'numero' ou 'email', usamos <Input> (que TEM label) */}
                        {(campo.tipo_campo === TipoCampoEnum.Numero || campo.tipo_campo === TipoCampoEnum.Email) && (
                           <Input
                            id={field.name}
                            // Passamos a 'label' diretamente
                            label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                            type={campo.tipo_campo === TipoCampoEnum.Numero ? 'number' : 'email'}
                            {...field}
                          />
                        )}
                        {/* ================================================================ */}
                      </div>
                    )}
                  />
                ))}
              </div>
            ))}
            <LoadingButton
              type="submit"
              isLoading={isSubmittingForm}
              className="w-full"
            >
              Salvar Respostas do(s) Formulário(s)
            </LoadingButton>
          </form>
        ) : (
          <p className="text-gray-600">Nenhum formulário associado a este tipo de evento.</p>
        )}
      </div>

      {/* --- SEÇÃO TAREFA 3: AJUSTES/GASTOS --- */}
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200">
        <h2 className="text-xl font-semibold mb-4 flex items-center">
          <DollarSign className="w-5 h-5 mr-2 text-green-600" />
          Meus Lançamentos (Gastos / Descontos)
        </h2>
        
        <AjusteDiariaForm 
          diaTrabalhoId={Number(diariaId)} 
          onAjusteSubmit={fetchAjustes} 
        />
        
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-2">Lançamentos Salvos</h3>
          {isLoadingAjustes ? (
            <p className="text-gray-600">Carregando lançamentos...</p>
          ) : ajustes.length > 0 ? (
            <div className="space-y-2">
              {ajustes.map(ajuste => (
                <div key={ajuste.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-md">
                  <div>
                    <span 
                      className={`font-semibold ${ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'text-red-600' : 'text-green-600'}`}
                    >
                      {ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? '- ' : '+ '}
                      R$ {Number(ajuste.valor).toFixed(2)}
                    </span>
                    <p className="text-sm text-gray-700">{ajuste.descricao}</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => handleAjusteDelete(ajuste.id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600">Nenhum lançamento para esta diária.</p>
          )}
        </div>
      </div>
      
    </div>
  );
};

export default PromotoraDiariaDetalhePage;