'use client';

import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, User, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/Auth/useAuth';
import { cn } from '@/lib/utils';
import ConfirmModal from '@/components/ui/ConfirmModal';

export const PromotoraBottomNav = () => {
  const location = useLocation();
  const { logout } = useAuth();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  
  // Verifica rota ativa (incluindo sub-rotas)
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path);

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    logout();
    setIsLogoutModalOpen(false);
  };

  const NavItem = ({ path, label, icon: Icon }: { path: string, label: string, icon: any }) => {
    const active = isActive(path);
    
    return (
      <Link 
        to={path} 
        className={cn(
          "flex-1 flex flex-col items-center justify-center gap-1 h-full relative transition-all duration-300 active:scale-95 group",
          active ? "text-[#e30613]" : "text-gray-400 hover:text-gray-600"
        )}
      >
        {/* Indicador de Ativo (Ponto Luminoso) */}
        {active && (
          <span className="absolute top-2 w-1 h-1 bg-[#e30613] rounded-full shadow-[0_0_8px_rgba(227,6,19,0.8)] animate-in fade-in zoom-in duration-300" />
        )}

        <Icon 
          className={cn(
            "w-6 h-6 transition-all duration-300",
            active ? "fill-current scale-110 drop-shadow-sm" : "group-hover:scale-105"
          )} 
          strokeWidth={active ? 2.5 : 2}
        />
        <span className={cn(
          "text-[10px] font-bold tracking-wide transition-all",
          active ? "opacity-100 translate-y-0" : "opacity-80 translate-y-0.5"
        )}>
          {label}
        </span>
      </Link>
    );
  };

  return (
    <>
      {/* Container Principal com Glassmorphism */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-xl border-t border-gray-200/60 pb-safe shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.03)]">
        <div className="flex justify-around items-center h-16 max-w-lg mx-auto px-2">
          
          {/* Item: Agenda (Dashboard) */}
          <NavItem 
            path="/promotora/dashboard" 
            label="Minha Agenda" 
            icon={Calendar} 
          />

          {/* Separador Visual */}
          <div className="w-px h-8 bg-gray-100 mx-1" />

          {/* Item: Perfil */}
          <NavItem 
            path="/promotora/perfil" 
            label="Meu Perfil" 
            icon={User} 
          />

          <div className="w-px h-8 bg-gray-100 mx-1" />
          
          {/* Item: Sair */}
          <button 
            onClick={handleLogoutClick}
            className="flex-1 flex flex-col items-center justify-center gap-1 h-full text-gray-300 hover:text-red-500 transition-colors active:scale-95 active:text-red-600 group"
          >
            <LogOut className="w-6 h-6 transition-transform group-hover:-translate-x-0.5" strokeWidth={2} />
            <span className="text-[10px] font-bold tracking-wide opacity-80">Sair</span>
          </button>

        </div>
      </nav>

      {/* Modal de Confirmação */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Sair do aplicativo"
        message="Tem certeza que deseja desconectar da sua conta?"
        onConfirm={handleConfirmLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
      />
    </>
  );
};