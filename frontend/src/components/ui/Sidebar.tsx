import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/Auth/useAuth";
import { 
  LayoutDashboard, Calendar, Users, Briefcase, Factory, 
  DollarSign, LogOut, User, FileText, Settings, Shirt, 
  ChevronLeft, ChevronRight, X 
} from "lucide-react";
import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isCollapsed: boolean;
  toggleSidebar: () => void;
  // Novas props
  isMobileOpen: boolean;
  closeMobile: () => void;
}

interface MenuItem {
  label: string;
  path: string;
  icon: React.ElementType; 
}

const menuItems: MenuItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Orçamentos", path: "/orcamentos", icon: FileText },
  { label: "Eventos", path: "/eventos", icon: Calendar },
  { label: "Clientes", path: "/clientes", icon: Users },
  { label: "Promotoras", path: "/promotoras", icon: Briefcase },
  { label: "Uniformes", path: "/uniformes", icon: Shirt },
  { label: "Fornecedores", path: "/fornecedores", icon: Factory },
  { label: "Financeiro", path: "/financeiro", icon: DollarSign },
  { label: "Formulários", path: "/formularios", icon: FileText },
  { label: "Usuários", path: "/usuarios", icon: User },
  { label: "Configuração", path: "/config", icon: Settings }
];

const sidebarContainerVariants: Variants = {
  expanded: { 
    width: "16rem", 
    transition: { type: "spring", stiffness: 100, damping: 20 }
  },
  collapsed: { 
    width: "5rem", 
    transition: { type: "spring", stiffness: 100, damping: 20 }
  }
};

const textVariants: Variants = {
  expanded: { opacity: 1, x: 0, display: "block", transition: { delay: 0.1 } },
  collapsed: { opacity: 0, x: -10, transitionEnd: { display: "none" } }
};

const Sidebar = ({ isCollapsed, toggleSidebar, isMobileOpen, closeMobile }: SidebarProps) => {
  const { logout, user } = useAuth(); 
  
  // Determina se devemos usar a animação de collapsed ou forçar expandido (mobile)
  // No mobile, sempre queremos ver o texto se o menu estiver aberto.
  const animateState = window.innerWidth < 768 ? "expanded" : (isCollapsed ? "collapsed" : "expanded");

  return (
    <>
    <motion.aside 
      initial={false}
      // No Desktop usa a lógica de collapse, no Mobile usa largura fixa se estiver "aberto" via CSS
      animate={animateState}
      variants={sidebarContainerVariants}
      className={cn(
        "bg-white text-slate-600 flex flex-col h-full border-r border-slate-200 shadow-sm z-50",
        // LÓGICA RESPONSIVA CRUCIAL:
        // Mobile (padrão): fixed, altura total, desliza da esquerda
        "fixed inset-y-0 left-0 transition-transform duration-300 ease-in-out md:translate-x-0 md:relative",
        // Se mobile fechado -> translate-x-full (esconde)
        // Se mobile aberto -> translate-x-0 (mostra)
        !isMobileOpen && "-translate-x-full md:translate-x-0",
        // No mobile a largura é fixa (ex: w-64), no desktop o motion controla
        "w-64 md:w-auto" 
      )}
    >
      {/* BOTÃO TOGGLE (Apenas Desktop) */}
      <button
        onClick={toggleSidebar}
        className="hidden md:block absolute -right-3 top-9 bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 p-1 rounded-full shadow-sm z-30 transition-colors"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* BOTÃO FECHAR (Apenas Mobile) */}
      <button
        onClick={closeMobile}
        className="md:hidden absolute right-4 top-6 text-slate-400 hover:text-red-600"
      >
        <X size={24} />
      </button>

      {/* HEADER */}
      <div className={cn("p-5 pb-6 shrink-0 flex items-center gap-3", isCollapsed && "justify-center px-2")}>
        <div className="w-8 h-8 bg-[#e30613] rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-md shadow-red-200 shrink-0">
          O
        </div>
        <motion.span 
          variants={textVariants}
          // Força display block no mobile
          className="text-lg font-bold tracking-tight text-slate-800 whitespace-nowrap overflow-hidden md:block"
        >
          Oppus<span className="text-[#e30613]">Admin</span>
        </motion.span>
      </div>

      {/* NAV */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={closeMobile} // Importante: fecha o menu ao clicar num link no mobile
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "relative flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group overflow-hidden",
                // Ajuste de justificação para mobile vs desktop collapsed
                (isCollapsed && window.innerWidth >= 768) ? "justify-center" : "justify-start gap-3",
                isActive ? "bg-red-50/80 text-[#e30613] font-bold shadow-sm ring-1 ring-red-100" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon 
                  size={20} 
                  className={cn(
                    "transition-colors shrink-0",
                    isActive ? "text-[#e30613]" : "text-slate-400 group-hover:text-slate-600"
                  )} 
                />
                
                {/* No mobile, queremos sempre ver o texto, então ignoramos variants do desktop às vezes */}
                <motion.span 
                    variants={textVariants} 
                    className={cn("whitespace-nowrap", window.innerWidth < 768 && "!opacity-100 !block !translate-x-0")}
                >
                  {item.label}
                </motion.span>

                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className={cn(
                      "absolute bg-[#e30613] rounded-full",
                      (isCollapsed && window.innerWidth >= 768) ? "bottom-1 w-1 h-1 left-1/2 -translate-x-1/2" : "left-0 w-1 h-5 rounded-r-full top-1/2 -translate-y-1/2"
                    )}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* FOOTER */}
      <div className="p-3 border-t border-slate-200 bg-white">
        <div className={cn(
          "flex items-center gap-2 p-2 rounded-xl transition-all",
          (isCollapsed && window.innerWidth >= 768) ? "justify-center bg-transparent" : "justify-between bg-slate-50 border border-slate-100"
        )}>
           {/* ... Conteúdo do footer igual, só preste atenção nos variants de texto que podem sumir no mobile se não forçar display block via CSS condicional igual fiz acima ... */}
           {/* Para simplificar, vou manter a lógica do pai mas recomendo aplicar a mesma lógica do NavLink aqui se o texto sumir */}
           <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
             <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 relative">
               <User size={16} />
             </div>
             <motion.div variants={textVariants} className={cn("flex flex-col min-w-0", window.innerWidth < 768 && "!opacity-100 !block !translate-x-0")}>
               {/* @ts-ignore */}
               <span className="text-xs font-bold text-slate-700 truncate">{user?.name || "Admin"}</span>
               <span className="text-[9px] text-slate-400 font-medium truncate">Online</span>
             </motion.div>
           </div>
           
           <button onClick={logout} className="p-1 hover:text-red-500"><LogOut size={16}/></button>
        </div>
      </div>
    </motion.aside>
    </>
  );
};

export default Sidebar;