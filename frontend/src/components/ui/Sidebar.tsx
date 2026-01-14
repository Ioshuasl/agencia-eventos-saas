import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/Auth/useAuth";
import { 
  LayoutDashboard, Calendar, Users, Briefcase, Factory, 
  DollarSign, LogOut, User, FileText, Settings, Shirt, 
  ChevronLeft, ChevronRight 
} from "lucide-react";
import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

// Interface para as Props (Estado vem do Pai)
interface SidebarProps {
  isCollapsed: boolean;
  toggleSidebar: () => void;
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

// Variantes de Animação
const sidebarContainerVariants: Variants = {
  expanded: { 
    width: "16rem", // 256px
    transition: { type: "spring", stiffness: 100, damping: 20 }
  },
  collapsed: { 
    width: "5rem", // 80px
    transition: { type: "spring", stiffness: 100, damping: 20 }
  }
};

const textVariants: Variants = {
  expanded: { opacity: 1, x: 0, display: "block", transition: { delay: 0.1 } },
  collapsed: { opacity: 0, x: -10, transitionEnd: { display: "none" } }
};

const Sidebar = ({ isCollapsed, toggleSidebar }: SidebarProps) => {
  const { logout, user } = useAuth(); 

  return (
    <motion.aside 
      initial={false} // Evita animação na montagem inicial
      animate={isCollapsed ? "collapsed" : "expanded"}
      variants={sidebarContainerVariants}
      className={cn(
        "bg-white text-slate-600 flex flex-col h-full border-r border-slate-200 shrink-0 shadow-sm relative z-20",
        // Importante: Removemos w-64 fixo daqui, pois o motion controla o width
      )}
    >
      {/* BOTÃO TOGGLE */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-9 bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 p-1 rounded-full shadow-sm z-30 transition-colors"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* HEADER */}
      <div className={cn("p-5 pb-6 shrink-0 flex items-center gap-3", isCollapsed && "justify-center px-2")}>
        <div className="w-8 h-8 bg-[#e30613] rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-md shadow-red-200 shrink-0">
          O
        </div>
        <motion.span 
          variants={textVariants}
          className="text-lg font-bold tracking-tight text-slate-800 whitespace-nowrap overflow-hidden"
        >
          Oppus<span className="text-[#e30613]">Admin</span>
        </motion.span>
      </div>

      {/* NAV (Com Scrollbar Oculta aplicada) */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "relative flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group overflow-hidden",
                isCollapsed ? "justify-center" : "justify-start gap-3",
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
                
                <motion.span variants={textVariants} className="whitespace-nowrap">
                  {item.label}
                </motion.span>

                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className={cn(
                      "absolute bg-[#e30613] rounded-full",
                      isCollapsed ? "bottom-1 w-1 h-1 left-1/2 -translate-x-1/2" : "left-0 w-1 h-5 rounded-r-full top-1/2 -translate-y-1/2"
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
          isCollapsed ? "justify-center bg-transparent" : "justify-between bg-slate-50 border border-slate-100"
        )}>
          <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 relative">
              <User size={16} />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>
            <motion.div variants={textVariants} className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-slate-700 truncate">
                {/* @ts-ignore */}
                {user?.name || "Admin"}
              </span>
              <span className="text-[9px] text-slate-400 font-medium truncate">Online</span>
            </motion.div>
          </div>

          <motion.button
            variants={textVariants}
            onClick={logout}
            title="Sair"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-white hover:shadow-sm transition-all shrink-0"
          >
            <LogOut size={16} />
          </motion.button>
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;