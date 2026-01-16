'use client';

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion'; // Certifique-se de ter framer-motion instalado
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  Loader2, 
  LogIn, 
  ChevronRight,
  Sparkles,
  AlertCircle
} from 'lucide-react';

// Hooks e Serviços
import { useAuth } from '../../hooks/Auth/useAuth';
import { loginSchema } from '../../schemas/AuthSchema';
import type { LoginFormData } from '../../types/Auth/AuthInterface';
import { loginService } from '../../api/Auth/AuthService';

// --- STYLES SYSTEM (Mobile First Premium) ---
const styles = {
  container: "min-h-screen flex flex-col justify-center items-center bg-gray-50/50 p-6 font-sans selection:bg-red-100",
  card: "w-full max-w-[400px] bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/50 overflow-hidden relative",
  headerBox: "pt-10 pb-6 px-8 text-center bg-gradient-to-b from-white to-gray-50/50",
  greeting: "text-xs font-bold text-[#e30613] uppercase tracking-widest mb-2 flex items-center justify-center gap-2",
  title: "text-2xl font-extrabold text-gray-900 tracking-tight",
  subtitle: "text-sm text-gray-400 font-medium mt-1",
  form: "p-8 pt-6 space-y-6",
  
  // Input Group com Animação de Foco
  inputWrapper: "space-y-1.5 group relative",
  inputContainer: "relative transition-transform duration-200 ease-out origin-center",
  inputIcon: "absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#e30613] transition-colors w-5 h-5 z-10",
  
  input: "w-full h-14 pl-12 pr-12 rounded-2xl bg-gray-100/50 border border-transparent text-gray-900 placeholder:text-gray-400 text-[16px] transition-all duration-300 focus:bg-white focus:border-[#e30613] focus:ring-4 focus:ring-red-500/10 outline-none disabled:opacity-60 data-[error=true]:border-red-200 data-[error=true]:bg-red-50/30 data-[error=true]:focus:ring-red-100",
  
  passwordToggle: "absolute right-0 top-0 h-full w-14 flex items-center justify-center text-gray-400 hover:text-gray-600 active:scale-90 transition-all z-10 rounded-r-2xl cursor-pointer",
  
  errorMsg: "flex items-center gap-1.5 text-[11px] text-red-500 font-bold ml-2 animate-in slide-in-from-left-2 fade-in duration-300",
  
  // Botões
  primaryButton: "w-full h-14 bg-[#e30613] hover:bg-[#c40510] active:scale-[0.98] text-white font-bold text-lg rounded-2xl shadow-lg shadow-red-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:shadow-none",
  registerButton: "w-full h-14 bg-white border-2 border-gray-100 text-gray-600 font-bold text-sm rounded-2xl active:bg-gray-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group",
  
  divider: "flex items-center gap-4 py-2",
  dividerLine: "h-px flex-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent",
  dividerText: "text-[10px] font-bold text-gray-300 uppercase tracking-widest",
};

// --- UTILS ---
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
};

// Função simples para formatar CPF visualmente enquanto digita
const formatCpfVisual = (v: string) => {
  v = v.replace(/\D/g, ''); // Remove tudo que não é dígito
  if (v.length > 11) v = v.slice(0, 11); // Limita a 11 dígitos
  return v
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1');
};

const PromotoraLoginPage = () => {
  const { login } = useAuth(); 
  const location = useLocation();
  const navigate = useNavigate();
  
  const [showPassword, setShowPassword] = useState(false);
  const [greeting, setGreeting] = useState("");

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema), 
  });

  // Watch input login para aplicar máscara inteligente
  const loginValue = watch('login');

  useEffect(() => {
    setGreeting(getGreeting());
  }, []);

  // Efeito de Máscara Inteligente (CPF vs Usuário)
  useEffect(() => {
    if (!loginValue) return;
    
    // Se o usuário começar a digitar apenas números, assumimos que é CPF
    const isNumeric = /^\d+[\d.-]*$/.test(loginValue);
    
    if (isNumeric) {
      const formatted = formatCpfVisual(loginValue);
      if (formatted !== loginValue) {
        setValue('login', formatted);
      }
    }
  }, [loginValue, setValue]);

  // Efeito de Sessão Expirada
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === 'true') {
      toast.info('Sua sessão expirou. Faça login novamente.');
      navigate(location.pathname, { replace: true });
    }
  }, [location, navigate]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      data.login.replace(/[^\w]/g, '')
      
      const responseData = await loginService(data, 'promotora');
      login(responseData, 'promotora'); 
      toast.success(`Bem-vinda de volta!`);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Verifique seus dados e tente novamente.';
      toast.error(message);
    }
  };

  return (
    <main className={styles.container}>
      <title>Login Promotora</title>

      <motion.div
        className={styles.card}
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* --- HEADER --- */}
        <div className={styles.headerBox}>
          <div className={styles.greeting}>
            <Sparkles className="w-3 h-3 text-[#e30613]" />
            {greeting}
          </div>
          <h1 className={styles.title}>Área da Promotora</h1>
          <p className={styles.subtitle}>Gerencie seus eventos e pagamentos</p>
        </div>

        {/* --- FORM --- */}
        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
          
          {/* Input Usuário/CPF */}
          <div className={styles.inputWrapper}>
            <div className={styles.inputContainer}>
              <User className={styles.inputIcon} />
              <input
                type="text"
                placeholder="Usuário ou CPF"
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
                Entrar
                <LogIn className="w-5 h-5 ml-1" />
              </>
            )}
          </button>

          {/* Divisor */}
          <div className={styles.divider}>
            <div className={styles.dividerLine} />
            <span className={styles.dividerText}>Novo por aqui?</span>
            <div className={styles.dividerLine} />
          </div>

          {/* Botão Cadastro */}
          <Link to="/promotora/cadastrar" className="block outline-none">
            <button type="button" className={styles.registerButton}>
              Criar minha conta
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#e30613] transition-colors" />
            </button>
          </Link>

        </form>
      </motion.div>
      
      {/* Footer simples para dar contexto */}
      <p className="mt-8 text-[10px] text-gray-400 font-medium uppercase tracking-widest opacity-60">
        Plataforma Segura &copy; {new Date().getFullYear()}
      </p>
    </main>
  );
};

export default PromotoraLoginPage;