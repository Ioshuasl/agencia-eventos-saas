import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/Auth/useAuth";
import { LayoutDashboard, Calendar, Users, Briefcase, Factory, DollarSign, LogOut, User, FileText, Settings, Shirt } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface MenuItems {
  label: string;
  path: string;
  icon: any
}

const sidebarVariants = {
  hidden: { x: -50, opacity: 0 },
  visible: { 
    x: 0, 
    opacity: 1,
    transition: { 
      type: "spring" as const, 
      stiffness: 100, 
      damping: 20,
      staggerChildren: 0.05, // Efeito Cascata: 50ms entre cada item
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { x: -20, opacity: 0 },
  visible: { x: 0, opacity: 1 }
};

const Sidebar = () => {
  const { logout } = useAuth();

  const menuItems: MenuItems[] = [
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={18} /> },
    { label: "Orçamentos", path: "/orcamentos", icon: <Calendar size={18} /> },
    { label: "Eventos", path: "/eventos", icon: <Calendar size={18} /> },
    { label: "Clientes", path: "/clientes", icon: <Users size={18} /> },
    { label: "Promotoras", path: "/promotoras", icon: <Briefcase size={18} /> },
    { label: "Uniformes", path: "/uniformes", icon: <Shirt size={18} /> },
    { label: "Fornecedores", path: "/fornecedores", icon: <Factory size={18} /> },
    { label: "Financeiro", path: "/financeiro", icon: <DollarSign size={18} /> },
    { label: "Formulários", path: "/formularios", icon: <FileText size={16}/>},
    { label: "Usuários", path: "/usuarios", icon: <User size={18} /> },
    { label: "Configuração do Sistema", path: "/config", icon: <Settings size={18}/>}
  ];

  return (
    <motion.aside 
      initial="hidden"
      animate="visible"
      variants={sidebarVariants}
      className="bg-white text-gray-700 flex flex-col h-screen border-r border-gray-200 w-64 shrink-0 shadow-sm relative z-20"
    >
      {/* HEADER / LOGO */}
      <motion.div 
        variants={itemVariants}
        className="p-6 border-b border-gray-100 flex items-center gap-2"
      >
        <div className="p-4 text-2xl font-bold border-b border-gray-200 tracking-wide text-[#e30613]">
          Oppus Admin
        </div>
      </motion.div>

      {/* MENU DE NAVEGAÇÃO */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200">
        {menuItems.map((item) => (
          <motion.div key={item.path} variants={itemVariants}>
            <NavLink
              to={item.path}
              className={({ isActive }) =>
                cn(
                  // Estilos Base
                  "relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group",
                  // Estado Inativo
                  "text-gray-500 hover:bg-gray-50 hover:text-[#e30613]",
                  // Estado Ativo (Moderno: Fundo sutil + Texto Forte)
                  isActive && "bg-red-50 text-[#e30613] font-semibold shadow-sm ring-1 ring-red-100"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {/* Ícone Animado: Rotaciona levemente no hover */}
                  <motion.span
                    initial={false}
                    animate={{ scale: isActive ? 1.1 : 1 }}
                    className={cn(
                      "transition-transform group-hover:scale-110",
                      isActive ? "text-[#e30613]" : "text-gray-400 group-hover:text-[#e30613]"
                    )}
                  >
                    {item.icon}
                  </motion.span>
                  
                  <span>{item.label}</span>

                  {/* Indicador Lateral (Pílula) para item ativo */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTabIndicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-[#e30613] rounded-r-full"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          </motion.div>
        ))}
      </nav>

      {/* FOOTER / LOGOUT */}
      <motion.div variants={itemVariants} className="p-4 border-t border-gray-100">
        <motion.button
          onClick={logout}
          whileHover={{ x: 4 }} // Micro-interação: Move para direita
          whileTap={{ scale: 0.96 }} // Micro-interação: Encolhe ao clicar
          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-500 rounded-xl hover:bg-gray-50 hover:text-red-600 transition-colors group"
        >
          <LogOut size={18} className="text-gray-400 group-hover:text-red-600 transition-colors" />
          <span>Sair do Sistema</span>
        </motion.button>
        
        <div className="mt-4 text-center">
          <p className="text-[10px] text-gray-300 uppercase font-semibold tracking-wider">
            Versão 1.0.0
          </p>
        </div>
      </motion.div>
    </motion.aside>
  );
};

export default Sidebar;