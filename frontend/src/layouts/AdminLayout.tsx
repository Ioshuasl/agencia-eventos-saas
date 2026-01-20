import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react"; // Ícone do menu
import Sidebar from "../components/ui/Sidebar";

const AdminLayout = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // Novo estado mobile

  return (
    <div className="flex h-screen w-full bg-slate-50 relative">
      
      {/* BACKDROP MOBILE 
        Cria um fundo escuro quando o menu está aberto no celular.
        Ao clicar nele, o menu fecha.
      */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden glass"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR 
        Agora passamos as props de controle mobile.
        Removemos a div 'hidden md:block' que envolvia ele.
      */}
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileMenuOpen}
        closeMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 h-full flex flex-col overflow-hidden">
        
        {/* HEADER MOBILE (Só aparece em telas pequenas < md) */}
        <header className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200 shrink-0">
            <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                    <Menu size={24} />
                </button>
                <span className="font-bold text-slate-800">Oppus<span className="text-[#e30613]">Admin</span></span>
            </div>
            {/* Aqui você pode por o Avatar do usuário no mobile se quiser */}
        </header>

        {/* CONTEÚDO SCROLLÁVEL */}
        <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] p-4 md:p-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;