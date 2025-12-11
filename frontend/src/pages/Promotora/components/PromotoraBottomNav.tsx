'use client';

import { Link, useLocation } from 'react-router-dom';
import { Home, User, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/Auth/useAuth';

export const PromotoraBottomNav = () => {
  const location = useLocation();
  const { logout } = useAuth();
  
  // Verifica se a rota atual começa com o caminho (para deixar ativo mesmo em sub-rotas)
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-16 flex z-50 sm:hidden pb-safe">
      <div className="flex-1 flex">
        <Link 
          to="/promotora/dashboard" 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            isActive('/promotora/dashboard') ? 'text-[#e30613]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          {/* Use fill-current para preencher o ícone quando ativo */}
          <Home className={`w-6 h-6 ${isActive('/promotora/dashboard') && !isActive('/promotora/perfil') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">Jobs</span>
        </Link>

        <Link 
          to="/promotora/perfil" 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            isActive('/promotora/perfil') ? 'text-[#e30613]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <User className={`w-6 h-6 ${isActive('/promotora/perfil') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">Perfil</span>
        </Link>
        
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