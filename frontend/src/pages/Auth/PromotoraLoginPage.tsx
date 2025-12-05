import { useEffect } from 'react'; // <--- IMPORTANTE
import { Link, useLocation, useNavigate } from 'react-router-dom'; // <--- IMPORTANTE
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
import { Button } from '@/components/ui/Button'; 

const PromotoraLoginPage = () => {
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
      
      // Remove o parâmetro da URL silenciosamente
      navigate(location.pathname, { replace: true });
    }
  }, [location, navigate]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      const responseData = await loginService(data, 'promotora');
      login(responseData, 'promotora'); 
      toast.success('Login realizado com sucesso!');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Erro inesperado. Tente novamente.';
      toast.error(message);
    }
  };

  return (
    <>
      <main className="flex items-center justify-center min-h-screen bg-gray-100 font-sans p-4">
        <title>Login Promotora</title>

        <motion.div
          className="w-full max-w-md p-6 sm:p-8 space-y-6 bg-white rounded-xl shadow-lg 
                     transition-all duration-300 hover:shadow-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Área da Promotora
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Acesse sua conta com seu usuário e senha
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
            <Input
              id="username"
              label="Usuário ou CPF"
              type="text"
              placeholder="Digite seu usuário ou CPF (apenas números)"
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

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-2 text-gray-500">
                Não tem uma conta?
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            asChild
          >
            <Link to="/promotora/cadastrar">
              Cadastre-se aqui
            </Link>
          </Button>

        </motion.div>
      </main>
    </>
  );
};

export default PromotoraLoginPage;