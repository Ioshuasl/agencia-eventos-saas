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
// --- API DE PONTO ADICIONADA ---
import { registrarPonto, type RegistroPontoResponse } from '@/api/RegistroPonto/registroPontoService';

// --- Schemas Zod ---
import { ajusteDiariaSchema, type AjusteDiariaFormData } from '@/schemas/AjusteDiariaSchema'; 

// --- Componentes da UI ---
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label'; 
import { 
  ArrowLeft, 
  DollarSign, 
  FileText, 
  Trash2, 
  Plus,
  // --- ÍCONES DE PONTO ADICIONADOS ---
  Clock,
  CheckCircle2,
  AlertCircle,
  Lock
} from 'lucide-react';

// --- Tipos e Enums ---
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum'; 
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum'; 
// --- ENUM DE PONTO ADICIONADO ---
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum'; 

// --- Interfaces Locais (Recebidas via location.state) ---
interface DiaTrabalho {
  id: number;
  data_trabalho: string;
  // --- CAMPOS COMPLETOS DA DIÁRIA ---
  horario_entrada: string | null;
  horario_saida: string | null;
  horas_trabalhadas: number | null;
}

interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}

interface EventoInfo {
  id: number;
  cliente_nome: string;
  evento_nome: string; // Adicionado na refatoração da página anterior
}

// (Componente AjusteDiariaForm permanece inalterado)
interface AjusteFormProps {
  diaTrabalhoId: number;
  onAjusteSubmit: () => void; 
}
const AjusteDiariaForm: React.FC<AjusteFormProps> = ({ diaTrabalhoId, onAjusteSubmit }) => {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm({
    resolver: zodResolver(ajusteDiariaSchema),
    defaultValues: {
      tipo: AjusteDiariaTipoEnum.GASTO_EXTRA,
      descricao: "",
      valor: undefined 
    }
  });

  const onSubmit = async (data: AjusteDiariaFormData) => {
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

// --- Helper para checar data ---
const getTodayISO = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
};

// ===============================================
// --- COMPONENTE PRINCIPAL DA PÁGINA ---
// ===============================================

const PromotoraDiariaDetalhePage = () => {
  const { diariaId } = useParams<{ diariaId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // 1. --- OBTÉM DADOS (passados da página anterior) ---
  const { diaria: diariaInicial, formularios, eventoInfo } = (location.state || {}) as {
    diaria: DiaTrabalho;
    formularios: FormularioComCampos[];
    eventoInfo: EventoInfo;
  };
  
  // 2. --- ESTADOS DA PÁGINA ---
  // A diária agora está no estado, para que possamos atualizá-la após bater o ponto
  const [diaria, setDiaria] = useState<DiaTrabalho | null>(diariaInicial);
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(true);
  const [isRegisteringPonto, setIsRegisteringPonto] = useState(false); // Estado de Ponto
  
  const { control, handleSubmit, formState: { isSubmitting: isSubmittingForm } } = useForm();
  
  // 3. --- EFEITOS (Hooks) ---
  
  // Se os dados não foram passados (ex: refresh F5), volta
  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Erro ao carregar dados da diária. Por favor, volte ao evento e tente novamente.");
      navigate(eventoInfo?.id ? `/promotora/eventos/${eventoInfo.id}` : '/promotora/dashboard');
    }
  }, [diaria, formularios, eventoInfo, navigate]);

  // Busca os ajustes (gastos) existentes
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
    if (diariaId) {
      fetchAjustes();
    }
  }, [diariaId]);


  // 4. --- HANDLERS (Funções de Ação) ---
  
  /**
   * TAREFA 1: Bater Ponto (Movido para cá)
   */
  const handleRegistrarPonto = async (tipo: TipoRegistroEnum) => {
    if (!diariaId) return;

    const getLocation = (): Promise<string> => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) resolve("Geolocalização não suportada");
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(`${pos.coords.latitude},${pos.coords.longitude}`),
          () => resolve("Não foi possível obter localização")
        );
      });
    };

    setIsRegisteringPonto(true);
    try {
      const localizacao = await getLocation();
      
      // Chama o serviço refatorado
      const response: RegistroPontoResponse = await registrarPonto(
        Number(diariaId), // Passa o ID da diária
        {
          tipo_registro: tipo,
          localizacao: localizacao
        }
      );

      toast.success(response.mensagem || `Registro de ${tipo} realizado!`);
      
      // ATUALIZA O ESTADO da diária local com os dados da resposta
      setDiaria(response.status_diaria as DiaTrabalho);

    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao registrar ponto.");
    } finally {
      setIsRegisteringPonto(false);
    }
  };

  /**
   * TAREFA 2: Enviar Formulários (Lógica inalterada)
   */
  const onFormularioSubmit = async (data: any) => {
    // ... (lógica inalterada)
    if (!diariaId) return;
    const respostasPayload = Object.keys(data).map(key => ({
      campo_id: parseInt(key.replace('campo_', '')),
      resposta: data[key]
    }));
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
  
  /**
   * TAREFA 3: Deletar Ajuste (Lógica inalterada)
   */
  const handleAjusteDelete = async (ajusteId: number) => {
    // ... (lógica inalterada)
    if (!confirm("Tem certeza que deseja excluir este lançamento?")) return;
    try {
      await deleteAjuste(ajusteId);
      toast.success("Lançamento excluído.");
      fetchAjustes(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao excluir lançamento.");
    }
  };
  
  // 5. --- RENDERIZAÇÃO ---
  
  if (!diaria) {
    return <div className="p-8 text-center">Carregando...</div>; 
  }
  
  // --- DERIVAÇÃO DE ESTADO PARA REGRAS DE NEGÓCIO ---
  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  const pontoEntradaRegistrado = !!diaria.horario_entrada;
  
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
            {eventoInfo.cliente_nome} - {eventoInfo.evento_nome}
          </p>
        </div>
      </div>

      {/* --- SEÇÃO TAREFA 1: BATER PONTO (MOVIDO PARA CÁ) --- */}
      {isHoje ? (
        <div className="bg-white p-4 rounded-lg shadow-lg border border-gray-200 mb-6">
          <h2 className="text-lg font-semibold mb-3">Ponto de Hoje</h2>
          
          {!diaria.horario_entrada && (
            <LoadingButton
              onClick={() => handleRegistrarPonto(TipoRegistroEnum.Entrada)}
              isLoading={isRegisteringPonto}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              <Clock className="w-4 h-4 mr-2" />
              Registrar Entrada
            </LoadingButton>
          )}

          {diaria.horario_entrada && !diaria.horario_saida && (
            <LoadingButton
              onClick={() => handleRegistrarPonto(TipoRegistroEnum.Saida)}
              isLoading={isRegisteringPonto}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              <Clock className="w-4 h-4 mr-2" />
              Registrar Saída
            </LoadingButton>
          )}

          {diaria.horario_entrada && diaria.horario_saida && (
            <div className="flex items-center justify-center p-3 bg-gray-100 rounded-md text-gray-700">
              <CheckCircle2 className="w-5 h-5 mr-2 text-green-600" />
              Ponto de hoje concluído!
            </div>
          )}
        </div>
      ) : (
         <div className="bg-white p-4 rounded-lg shadow-lg border border-yellow-300 mb-6">
           <div className="flex items-center text-yellow-700">
              <AlertCircle className="w-5 h-5 mr-2" />
              <p className="font-semibold">Não é possível bater o ponto (diária não é de hoje).</p>
           </div>
        </div>
      )}

      {/* --- SEÇÃO TAREFA 2: FORMULÁRIOS (COM REGRA DE NEGÓCIO) --- */}
      <div className="relative">
        {/* Camada de Bloqueio (se ponto não batido) */}
        {!pontoEntradaRegistrado && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-lg">
            <Lock className="w-8 h-8 text-gray-500 mb-2" />
            <p className="font-semibold text-gray-700">Registre a Entrada para liberar os formulários.</p>
          </div>
        )}
        
        <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 mb-6 ${!pontoEntradaRegistrado ? 'opacity-50' : ''}`}>
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <FileText className="w-5 h-5 mr-2 text-blue-600" />
            Formulários do Dia
          </h2>
          
          {formularios.length > 0 ? (
            <form onSubmit={handleSubmit(onFormularioSubmit)} className="space-y-6">
              {/* ... (Renderização dos campos do formulário - inalterada) ... */}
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
                          {campo.tipo_campo === TipoCampoEnum.Texto && (
                            <div className="space-y-2">
                              <Label htmlFor={field.name}>{`${campo.label}${campo.obrigatorio ? '*' : ''}`}</Label>
                              <Textarea id={field.name} {...field} />
                            </div>
                          )}
                          {(campo.tipo_campo === TipoCampoEnum.Numero || campo.tipo_campo === TipoCampoEnum.Email) && (
                            <Input
                              id={field.name}
                              label={`${campo.label}${campo.obrigatorio ? '*' : ''}`}
                              type={campo.tipo_campo === TipoCampoEnum.Numero ? 'number' : 'email'}
                              {...field}
                            />
                          )}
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
                disabled={!pontoEntradaRegistrado || isSubmittingForm} // Desabilita o botão
              >
                Salvar Respostas do(s) Formulário(s)
              </LoadingButton>
            </form>
          ) : (
            <p className="text-gray-600">Nenhum formulário associado a este tipo de evento.</p>
          )}
        </div>
      </div>

      {/* --- SEÇÃO TAREFA 3: AJUSTES/GASTOS (COM REGRA DE NEGÓCIO) --- */}
      <div className="relative">
        {/* Camada de Bloqueio (se ponto não batido) */}
        {!pontoEntradaRegistrado && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-lg">
            <Lock className="w-8 h-8 text-gray-500 mb-2" />
            <p className="font-semibold text-gray-700">Registre a Entrada para liberar os lançamentos.</p>
          </div>
        )}
        
        <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 ${!pontoEntradaRegistrado ? 'opacity-50' : ''}`}>
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <DollarSign className="w-5 h-5 mr-2 text-green-600" />
            Meus Lançamentos (Gastos / Descontos)
          </h2>
          
          {/* Desabilita o formulário de gastos se o ponto não foi batido */}
          <fieldset disabled={!pontoEntradaRegistrado}>
            <AjusteDiariaForm 
              diaTrabalhoId={Number(diariaId)} 
              onAjusteSubmit={fetchAjustes} 
            />
          </fieldset>
          
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Lançamentos Salvos</h3>
            {isLoadingAjustes ? (
              <p className="text-gray-600">Carregando lançamentos...</p>
            ) : ajustes.length > 0 ? (
              <div className="space-y-2">
                {ajustes.map(ajuste => (
                  <div key={ajuste.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-md">
                    <div>
                      <span className={`font-semibold ${ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'text-red-600' : 'text-green-600'}`}>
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
                      disabled={!pontoEntradaRegistrado} // Desabilita o botão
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
      
    </div>
  );
};

export default PromotoraDiariaDetalhePage;