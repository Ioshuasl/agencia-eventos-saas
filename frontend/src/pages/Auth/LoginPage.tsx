import { useEffect } from 'react'; // <--- IMPORTANTE
import { useLocation, useNavigate } from 'react-router-dom'; // <--- IMPORTANTE
import { useForm } from 'react-hook-form';
import { useAuth } from '../../hooks/Auth/useAuth';
import { Input } from '../../components/ui/Input';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '../../schemas/AuthSchema';
import type { LoginFormData } from '../../types/Auth/AuthInterface';
import { loginService } from '../../api/Auth/AuthService';
import { toast } from 'react-toastify';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { motion } from 'framer-motion';
//@ts-ignore
import OppusLogo from '../../assets/logo-oppus.jpeg'

const LoginPage = () => {
  const { login } = useAuth();
  
  // Hooks de navegação
  const location = useLocation();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  // EFEITO PARA EXIBIR TOAST DE SESSÃO EXPIRADA
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === 'true') {
      toast.error('Sua sessão expirou. Por favor, faça login novamente.');
      
      // Remove o parâmetro da URL para que o toast não apareça num F5 manual
      navigate(location.pathname, { replace: true });
    }
  }, [location, navigate]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      const responseData = await loginService(data, 'admin');
      login(responseData, 'admin');
      toast.success('Login realizado com sucesso!');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Erro inesperado. Tente novamente.';
      toast.error(message);
    }
  };

  return (
    <main className="flex items-center justify-center min-h-screen bg-gray-100 font-sans">
      <title>Login</title>

      <motion.div
        className="w-full max-w-md p-8 space-y-8 bg-white rounded-xl shadow-lg 
                   transition-all duration-300 hover:shadow-xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Bem-vindo(a) à Oppus
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Acesse sua conta de administrador
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          <Input
            id="login"
            label="E-mail, CPF ou Usuário" 
            type="text" // Mudado de 'email' para 'text' para aceitar CPF/Username
            placeholder="Digite seu e-mail, CPF ou usuário"
            autoComplete="username"
            error={errors.login?.message}
            {...register('login')}
          />
          <Input
            id="senha"
            label="Senha"
            type="password"
            placeholder="********"
            autoComplete="current-password"
            error={errors.senha?.message}
            {...register('senha')}
          />

          <LoadingButton
            type="submit"
            isLoading={isSubmitting}
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90 w-full"
          >
            {isSubmitting ? 'Entrando...' : 'Entrar'}
          </LoadingButton>
        </form>
      </motion.div>
    </main>
  );
};

export default LoginPage;