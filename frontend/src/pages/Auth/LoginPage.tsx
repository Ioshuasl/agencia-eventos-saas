import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../hooks/Auth/useAuth';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '../../schemas/AuthSchema';
import type { LoginType, LoginFormData } from '../../types/Auth/AuthInterface';
import { loginService } from '../../api/Auth/AuthService';

const LoginPage = () => {
  const [loginType, setLoginType] = useState<LoginType>('admin');
  const { login } = useAuth();
  const [apiError, setApiError] = useState<string | null>(null);

  // Configuração do React Hook Form com o resolver do Zod
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  // Função chamada ao submeter o formulário
  const onSubmit = async (data: LoginFormData) => {
    setApiError(null);
    try {
      // Chama a função de serviço abstraída
      const responseData = await loginService(data, loginType);
      // Passa a resposta para o contexto de autenticação
      login(responseData, loginType);
    } catch (error: any) {
      setApiError(error.response?.data?.message || 'Erro inesperado. Tente novamente.');
    }
  };


  return (
    <main className="flex items-center justify-center min-h-screen bg-gray-50 font-sans">
      <title>Login</title>
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-xl shadow-lg">
        {/* Cabeçalho */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Bem-vindo(a) à Oppus
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Acesse sua conta para continuar
          </p>
        </div>

        {/* Abas de Seleção de Tipo de Login */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setLoginType('admin')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50
              ${loginType === 'admin' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:bg-gray-200'}
            `}
          >
            Administrador
          </button>
          <button
            onClick={() => setLoginType('promotora')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50
              ${loginType === 'promotora' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:bg-gray-200'}
            `}
          >
            Promotor(a)
          </button>
        </div>

        {/* Container para a Animação de Transição */}
        <div className="relative h-48 overflow-hidden">
          {/* Formulário de Admin */}
          <form
            // A submissão é controlada pelo botão externo
            noValidate
            // Controla a visibilidade e posição com base no 'loginType'
            className={`absolute top-0 left-0 w-full space-y-6 transition-all duration-300 ease-in-out
              ${loginType === 'admin' ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-full'}
            `}
          >
            <Input
              id="admin-login"
              label="E-mail"
              type="email"
              placeholder="seuemail@exemplo.com"
              autoComplete="email"
              error={loginType === 'admin' ? errors.login?.message : ''}
              {...register('login')}
            />
            <Input
              id="admin-senha"
              label="Senha"
              type="password"
              placeholder="********"
              autoComplete="current-password"
              error={loginType === 'admin' ? errors.senha?.message : ''}
              {...register('senha')}
            />
          </form>

          {/* Formulário de Promotora */}
          <form
            noValidate
            className={`absolute top-0 left-0 w-full space-y-6 transition-all duration-300 ease-in-out
              ${loginType === 'promotora' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'}
            `}
          >
            <Input
              id="promotora-login"
              label="Username"
              type="text"
              placeholder="ex: ana.silva"
              autoComplete="username"
              error={loginType === 'promotora' ? errors.login?.message : ''}
              {...register('login')}
            />
            <Input
              id="promotora-senha"
              label="Senha"
              type="password"
              placeholder="********"
              autoComplete="current-password"
              error={loginType === 'promotora' ? errors.senha?.message : ''}
              {...register('senha')}
            />
          </form>
        </div>

        {/* Exibição de Erro da API */}
        {apiError && (
          <div className="p-3 text-center text-sm text-red-800 bg-red-100 rounded-lg">
            {apiError}
          </div>
        )}

        {/* Botão de Ação Compartilhado */}
        <Button type="button" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
          {isSubmitting ? 'Entrando...' : 'Entrar'}
        </Button>
      </div>
    </main>
  );
};

export default LoginPage;