import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/ui/Sidebar";

const AdminLayout = () => {
  // Estado elevado para o Layout
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-full bg-slate-50">
      
      {/* Renderizamos o Sidebar diretamente. 
        Ele é um 'motion.aside' que vai animar sua própria largura.
        O Flexbox do pai vai respeitar essa largura automaticamente.
      */}
      <div className="hidden md:block h-full"> 
         <Sidebar 
            isCollapsed={isSidebarCollapsed} 
            toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
         />
      </div>

      {/* Área Principal: flex-1
        Como é flex-1, ele vai ocupar (100% - largura_do_sidebar).
        Quando o sidebar anima de 256px para 80px, este main cresce automaticamente.
        Adicionei também as classes para ocultar scrollbar aqui.
      */}
      <main className="flex-1 h-full overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <div className="w-full h-full"> 
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;