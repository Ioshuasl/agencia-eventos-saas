import { Link, useLocation } from 'react-router-dom';
import { Home, User, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/Auth/useAuth';

export const BottomNav = () => {
  const location = useLocation(); // Hook para saber em qual página estamos
  const { logout } = useAuth(); // Trazendo o logout para cá se desejar, ou deixe apenas no perfil

  // Função auxiliar para verificar se o link está ativo
  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-16 flex z-50 sm:hidden pb-safe">
      <div className="flex-1 flex">
        {/* Botão INÍCIO / JOBS */}
        <Link 
          to="/promotora/dashboard" 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            isActive('/promotora/dashboard') ? 'text-[#e30613]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Home className={`w-6 h-6 ${isActive('/promotora/dashboard') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">Jobs</span>
        </Link>

        {/* Botão PERFIL */}
        <Link 
          to="/promotora/perfil" 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            isActive('/promotora/perfil') ? 'text-[#e30613]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <User className={`w-6 h-6 ${isActive('/promotora/perfil') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">Perfil</span>
        </Link>
        
        {/* Opcional: Botão SAIR (Ou você pode deixar isso dentro da tela de Perfil) */}
        <button 
          onClick={logout}
          className="flex-1 flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-[10px] font-medium">Sair</span>
        </button>
      </div>
    </nav>
  );
};