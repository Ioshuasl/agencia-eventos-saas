import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { clienteSchema, type ClienteFormData } from '../../../schemas/ClienteSchema';
import { autoCadastroCliente } from '../../../api/Cliente/ClienteService';
import { Input } from '../../../components/ui/Input';
import { MaskedInput } from '../../../components/ui/MaskedInput';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { buscarCNPJ } from '@/functions/BuscarCnpj';
import { Search, CheckCircle } from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ufsBrasil } from '../../../constants/ufsBrasil';
import { cn } from "@/lib/utils";
import { buscarCEP } from '@/functions/buscarCep';
import type { ClienteInterface } from '@/types/Cliente/ClienteInterface';

const ClienteAutoCadastroPage = () => {
    const [apiError, setApiError] = useState<string | null>(null);
    const [isConsultingCep, setIsConsultingCep] = useState(false);
    const [isConsultingCnpj, setIsConsultingCnpj] = useState(false);
    const [success, setSuccess] = useState(false);

    const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

    const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, control, watch } = useForm<ClienteFormData>({
        resolver: zodResolver(clienteSchema),
        mode: 'onBlur',
        defaultValues: {
            endereco: {
                estado: undefined // Garante que o select comece vazio
            }
        }
    });

    const onSubmit = async (data: ClienteFormData) => {
        setApiError(null);
        try {
            await autoCadastroCliente(data as ClienteInterface);
            setSuccess(true);
            toast.success('Cadastro realizado com sucesso!');
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || 'Erro ao realizar cadastro. Tente novamente.';
            setApiError(errorMessage);
            toast.error(errorMessage);
        }
    };

    const handleConsultaCnpj = async (cnpjValue?: string) => {
        const cnpj = cnpjValue || watch('cnpj');

        if (!cnpj || cnpj.length < 14) {
            return; // Silencioso se estiver vazio, validação do form cuida do resto
        }

        setIsConsultingCnpj(true);
        setApiError(null);

        try {
            const data = await buscarCNPJ(cnpj);

            setValue('razao_social', data.razao_social, { shouldValidate: true });
            setValue('nome_fantasia', data.nome_fantasia || data.razao_social, { shouldValidate: true });
            setValue('telefone_empresa', data.ddd_telefone_1, { shouldValidate: true });

            const logradouroCompleto = data.descricao_tipo_de_logradouro
                ? `${data.descricao_tipo_de_logradouro} ${data.logradouro}`
                : data.logradouro;

            setValue('endereco.logradouro', logradouroCompleto, { shouldValidate: true });
            setValue('endereco.numero', data.numero === 'S/N' ? '' : data.numero, { shouldValidate: true });
            setValue('endereco.complemento', data.complemento, { shouldValidate: true });
            setValue('endereco.bairro', data.bairro, { shouldValidate: true });
            setValue('endereco.cep', data.cep.replace(/[^\d]/g, ''), { shouldValidate: true });
            setValue('endereco.cidade', data.municipio, { shouldValidate: true });
            setValue('endereco.estado', data.uf, { shouldValidate: true });

            toast.success("Dados preenchidos automaticamente!");
        } catch (error: any) {
            toast.error("Não foi possível buscar os dados deste CNPJ.");
        } finally {
            setIsConsultingCnpj(false);
        }
    };

    const handleConsultaCep = async (cepValue?: string) => {
        const cep = cepValue || watch('endereco.cep');
        if (!cep || cep.length < 8) return;

        setIsConsultingCep(true);
        try {
            const data = await buscarCEP(cep);
            setValue('endereco.logradouro', data.street, { shouldValidate: true });
            setValue('endereco.bairro', data.neighborhood, { shouldValidate: true });
            setValue('endereco.cidade', data.city, { shouldValidate: true });
            setValue('endereco.estado', data.state as any, { shouldValidate: true });
            toast.success("Endereço encontrado!");
        } catch (error: any) {
            toast.error("CEP não encontrado.");
        } finally {
            setIsConsultingCep(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full text-center">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Cadastro Realizado!</h2>
                    <p className="text-gray-600 mb-6">
                        Seus dados foram enviados com sucesso. Nossa equipe entrará em contato em breve.
                    </p>
                    <a href="/" className="text-[#e30613] hover:underline font-medium">
                        Voltar para o início
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-4xl">
                {/* Logo ou Título da Empresa Aqui */}
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    Cadastro de Cliente
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Preencha os dados abaixo para se cadastrar em nossa plataforma.
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-5xl">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                        {/* Seção Empresa */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 border-b pb-2">Dados da Empresa</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="relative">
                                    <Controller
                                        name="cnpj"
                                        control={control}
                                        render={({ field: { onChange, onBlur, value, ref } }) => (
                                            <MaskedInput
                                                id="cnpj"
                                                label="CNPJ *"
                                                mask="00.000.000/0000-00"
                                                unmask={true}
                                                value={value || ''}
                                                onAccept={(val) => {
                                                    onChange(val);
                                                    if (String(val).length === 14) handleConsultaCnpj(String(val));
                                                }}
                                                onBlur={onBlur}
                                                ref={ref}
                                                disabled={isConsultingCnpj}
                                                error={errors.cnpj?.message}
                                                className={cn("pr-12", focusStyle)}
                                            />
                                        )}
                                    />
                                    <LoadingButton
                                        type="button"
                                        onClick={() => handleConsultaCnpj()}
                                        isLoading={isConsultingCnpj}
                                        className={cn(
                                            "absolute right-[0px] bottom-[0px] h-[calc(67%-2px)] aspect-square p-0 flex items-center justify-center rounded-l-none rounded-r-md border-l border-gray-300 bg-gray-50 text-gray-600 hover:bg-gray-100",
                                            focusStyle
                                        )}
                                    >
                                        <Search size={16} />
                                    </LoadingButton>
                                </div>

                                <Input id="nome_fantasia" label="Nome Fantasia *" {...register('nome_fantasia')} error={errors.nome_fantasia?.message} className={cn(focusStyle)} />
                                <Input id="razao_social" label="Razão Social" {...register('razao_social')} error={errors.razao_social?.message} className={cn(focusStyle)} />

                                <Controller
                                    name="telefone_empresa"
                                    control={control}
                                    render={({ field: { onChange, onBlur, value, ref } }) => (
                                        <MaskedInput
                                            id="telefone_empresa"
                                            label="Telefone da Empresa *"
                                            mask="(00) 0000[0]-0000"
                                            unmask={true}
                                            value={value || ''}
                                            onAccept={onChange}
                                            onBlur={onBlur}
                                            ref={ref}
                                            error={errors.telefone_empresa?.message}
                                            className={cn(focusStyle)}
                                        />
                                    )}
                                />

                                <Input id="inscricao_estadual" label="Inscrição Estadual" {...register('inscricao_estadual')} error={errors.inscricao_estadual?.message} className={cn(focusStyle)} />
                                <Input id="inscricao_municipal" label="Inscrição Municipal" {...register('inscricao_municipal')} error={errors.inscricao_municipal?.message} className={cn(focusStyle)} />
                            </div>
                        </section>

                        {/* Seção Representante */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 border-b pb-2">Dados do Representante</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input id="representante" label="Nome do Representante" {...register('representante')} error={errors.representante?.message} className={cn(focusStyle)} />

                                <Controller
                                    name="cpf_representante"
                                    control={control}
                                    render={({ field: { onChange, onBlur, value, ref } }) => (
                                        <MaskedInput
                                            id="cpf_representante"
                                            label="CPF do Representante"
                                            mask="000.000.000-00"
                                            unmask={true}
                                            value={value || ''}
                                            onAccept={onChange}
                                            onBlur={onBlur}
                                            ref={ref}
                                            error={errors.cpf_representante?.message}
                                            className={cn(focusStyle)}
                                        />
                                    )}
                                />

                                <Controller
                                    name="telefone_representante"
                                    control={control}
                                    render={({ field: { onChange, onBlur, value, ref } }) => (
                                        <MaskedInput
                                            id="telefone_representante"
                                            label="Telefone do Representante"
                                            mask="(00) 00000-0000"
                                            unmask={true}
                                            value={value || ''}
                                            onAccept={onChange}
                                            onBlur={onBlur}
                                            ref={ref}
                                            error={errors.telefone_representante?.message}
                                            className={cn(focusStyle)}
                                        />
                                    )}
                                />
                            </div>
                        </section>

                        {/* Seção Endereço */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 border-b pb-2">Endereço</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Controller
                                    name="endereco.cep"
                                    control={control}
                                    render={({ field: { onChange, onBlur, value, ref } }) => (
                                        <MaskedInput
                                            id="endereco.cep"
                                            label="CEP *"
                                            mask="00000-000"
                                            unmask={true}
                                            value={value || ''}
                                            onAccept={(val) => {
                                                onChange(val);
                                                if (String(val).length === 8) handleConsultaCep(String(val));
                                            }}
                                            onBlur={onBlur}
                                            ref={ref}
                                            disabled={isConsultingCep}
                                            error={errors.endereco?.cep?.message}
                                            className={cn("pr-12", focusStyle)}
                                        />
                                    )}
                                />
                                <div className="md:col-span-2">
                                    <Input id="endereco.logradouro" label="Logradouro" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                                </div>
                                <Input id="endereco.numero" label="Número" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                                <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                                <Input id="endereco.bairro" label="Bairro" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />
                                <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />
                                <div>
                                    <label htmlFor="endereco.estado" className="block text-sm font-medium text-gray-700">Estado (UF) *</label>
                                    <Controller
                                        name="endereco.estado"
                                        control={control}
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                                <SelectTrigger id="endereco.estado" className={cn("w-full mt-1 bg-white", focusStyle)}>
                                                    <SelectValue placeholder="Selecione..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {ufsBrasil.map((uf) => (
                                                        <SelectItem key={uf.sigla} value={uf.sigla}>
                                                            {uf.sigla} - {uf.nome}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                    {errors.endereco?.estado && <p className="mt-1 text-sm text-red-600">{errors.endereco.estado.message}</p>}
                                </div>
                            </div>
                        </section>

                        {apiError && <div className="rounded-md bg-red-50 p-4 border border-red-200"><p className="text-sm text-red-700 text-center">{apiError}</p></div>}

                        <div className="pt-4">
                            <LoadingButton
                                type="submit"
                                isLoading={isSubmitting}
                                className={cn("w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613]", focusStyle)}
                            >
                                Confirmar Cadastro
                            </LoadingButton>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ClienteAutoCadastroPage;