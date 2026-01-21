import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { 
  Lock, 
  Eye, 
  EyeOff, 
  Loader2, 
  LogIn, 
  ShieldCheck, 
  AlertCircle,
  User
} from 'lucide-react';

// Hooks, Services e Types
import { useAuth } from '../../hooks/Auth/useAuth';
import { loginService } from '../../api/Auth/AuthService';
import { loginSchema } from '../../schemas/AuthSchema';
import type { LoginFormData } from '../../types/Auth/AuthInterface';

// Assets
import OppusLogo from '../../assets/oppus.png';

// --- STYLES SYSTEM ---
const styles = {
  container: "min-h-screen flex flex-col justify-center items-center bg-gray-50/50 p-6 font-sans selection:bg-red-100",
  card: "w-full max-w-[400px] bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/50 overflow-hidden relative",
  headerBox: "pt-10 pb-6 px-8 text-center bg-gradient-to-b from-white to-gray-50/50 flex flex-col items-center",
  
  // Tipografia Ajustada
  title: "text-lg font-bold text-gray-900 tracking-tight mt-4", // Fonte diminuída
  
  form: "p-8 pt-6 space-y-6",
  
  // Inputs
  inputWrapper: "space-y-1.5 group relative",
  inputContainer: "relative transition-transform duration-200 ease-out origin-center",
  inputIcon: "absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#e30613] transition-colors w-5 h-5 z-10",
  input: "w-full h-14 pl-12 pr-12 rounded-2xl bg-gray-100/50 border border-transparent text-gray-900 placeholder:text-gray-400 text-[16px] transition-all duration-300 focus:bg-white focus:border-[#e30613] focus:ring-4 focus:ring-red-500/10 outline-none disabled:opacity-60 data-[error=true]:border-red-200 data-[error=true]:bg-red-50/30 data-[error=true]:focus:ring-red-100",
  passwordToggle: "absolute right-0 top-0 h-full w-14 flex items-center justify-center text-gray-400 hover:text-gray-600 active:scale-90 transition-all z-10 rounded-r-2xl cursor-pointer",
  errorMsg: "flex items-center gap-1.5 text-[11px] text-red-500 font-bold ml-2 animate-in slide-in-from-left-2 fade-in duration-300",
  
  // Botão
  primaryButton: "w-full h-14 bg-[#e30613] hover:bg-[#c40510] active:scale-[0.98] text-white font-bold text-lg rounded-2xl shadow-lg shadow-red-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:shadow-none",
};

const LoginPage = () => {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  // EFEITO PARA EXIBIR TOAST DE SESSÃO EXPIRADA
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === 'true') {
      toast.error('Sua sessão expirou. Por favor, faça login novamente.');
      navigate(location.pathname, { replace: true });
    }
  }, [location, navigate]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      const responseData = await loginService(data, 'admin');
      login(responseData, 'admin');
      toast.success('Login administrativo realizado com sucesso!', { duration: 1000 });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Erro inesperado. Tente novamente.';
      toast.error(message);
    }
  };

  return (
    <main className={styles.container}>
      <title>Login Administrativo | Oppus</title>

      <motion.div
        className={styles.card}
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* --- HEADER --- */}
        <div className={styles.headerBox}>
          {/* Logo Oppus */}
          <motion.img 
            src={OppusLogo} 
            alt="Oppus Logo" 
            className="h-16 object-contain mb-2"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          />
          
          <div className="flex items-center gap-2 text-[#e30613] bg-red-50 px-3 py-1 rounded-full mt-2">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Acesso Administrativo</span>
          </div>
          
          <h1 className={styles.title}>Bem-vindo de volta</h1>
          {/* Subtítulo removido conforme solicitado */}
        </div>

        {/* --- FORM --- */}
        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          
          {/* Input Login (Email/User/CPF) */}
          <div className={styles.inputWrapper}>
            <div className={styles.inputContainer}>
              <User className={styles.inputIcon} />
              <input
                id="login"
                type="text"
                placeholder="E-mail ou Usuário"
                autoComplete="username"
                className={styles.input}
                data-error={!!errors.login}
                {...register('login')}
              />
            </div>
            {errors.login && (
              <span className={styles.errorMsg}>
                <AlertCircle className="w-3 h-3" /> {errors.login.message}
              </span>
            )}
          </div>

          {/* Input Senha */}
          <div className={styles.inputWrapper}>
            <div className={styles.inputContainer}>
              <Lock className={styles.inputIcon} />
              <input
                id="senha"
                type={showPassword ? "text" : "password"}
                placeholder="Sua senha"
                autoComplete="current-password"
                className={styles.input}
                data-error={!!errors.senha}
                {...register('senha')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={styles.passwordToggle}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.senha && (
              <span className={styles.errorMsg}>
                <AlertCircle className="w-3 h-3" /> {errors.senha.message}
              </span>
            )}
          </div>

          {/* Botão Principal */}
          <button
            type="submit"
            disabled={isSubmitting}
            className={styles.primaryButton}
          >
            {isSubmitting ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                Acessar Painel
                <LogIn className="w-5 h-5 ml-1" />
              </>
            )}
          </button>

        </form>
      </motion.div>
      
      {/* Footer */}
      <p className="mt-8 text-[10px] text-gray-400 font-medium uppercase tracking-widest opacity-60">
        Oppus &copy; {new Date().getFullYear()} • Painel Administrativo
      </p>
    </main>
  );
};

export default LoginPage;