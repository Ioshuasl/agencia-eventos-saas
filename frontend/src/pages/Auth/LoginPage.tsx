import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../hooks/Auth/useAuth';
import { Input } from '../../components/ui/Input';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '../../schemas/AuthSchema';
import type { LoginType, LoginFormData } from '../../types/Auth/AuthInterface';
import { loginService } from '../../api/Auth/AuthService';
import { toast } from 'react-toastify'; // ✅ Import do toast
import { LoadingButton } from '@/components/ui/LoadingButton';

const LoginPage = () => {
  const [loginType, setLoginType] = useState<LoginType>('admin');
  const { login } = useAuth();

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    reset();
  }, [loginType, reset]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      const responseData = await loginService(data, loginType);
      login(responseData, loginType);

      toast.success('Login realizado com sucesso!');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Erro inesperado. Tente novamente.';
      toast.error(message);
    }
  };

  const isLoginAdmin = loginType === 'admin';
  const loginLabel = isLoginAdmin ? 'E-mail' : 'Username';
  const loginTypeAttr = isLoginAdmin ? 'email' : 'text';
  const loginPlaceholder = isLoginAdmin ? 'seuemail@exemplo.com' : 'ex: ana.silva';
  const loginAutoComplete = isLoginAdmin ? 'email' : 'username';

  return (
    <main className="flex items-center justify-center min-h-screen bg-gray-50 font-sans">
      <title>Login</title>
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-xl shadow-lg">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Bem-vindo(a) à Oppus
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Acesse sua conta para continuar
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setLoginType('admin')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors
              ${isLoginAdmin ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:bg-gray-200'}
            `}
          >
            Administrador
          </button>
          <button
            onClick={() => setLoginType('promotora')}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors
              ${!isLoginAdmin ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:bg-gray-200'}
            `}
          >
            Promotor(a)
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          <Input
            key={`login-input-${loginType}`} 
            id="login"
            label={loginLabel}
            type={loginTypeAttr}
            placeholder={loginPlaceholder}
            autoComplete={loginAutoComplete}
            error={errors.login?.message}
            {...register('login')}
          />
          <Input
            key={`senha-input-${loginType}`}
            id="senha"
            label="Senha"
            type="password"
            placeholder="********"
            autoComplete="current-password"
            error={errors.senha?.message}
            {...register('senha')}
          />

          <LoadingButton type="submit" isLoading={isSubmitting}>
            {isSubmitting ? 'Entrando...' : 'Entrar'}
          </LoadingButton>
        </form>
      </div>
    </main>
  );
};

export default LoginPage;
