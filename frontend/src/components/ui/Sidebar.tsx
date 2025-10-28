import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/Auth/useAuth";
import { LayoutDashboard, Calendar, Users, Briefcase, Factory, DollarSign, LogOut, User } from "lucide-react";

const Sidebar = () => {
  const { logout } = useAuth();

  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={18} /> },
    { label: "Orçamentos", path: "/orcamentos", icon: <Calendar size={18}/>},
    { label: "Eventos", path: "/eventos", icon: <Calendar size={18} /> },
    { label: "Clientes", path: "/clientes", icon: <Users size={18} /> },
    { label: "Promotoras", path: "/promotoras", icon: <Briefcase size={18} /> },
    { label: "Fornecedores", path: "/fornecedores", icon: <Factory size={18} /> },
    { label: "Financeiro", path: "/financeiro", icon: <DollarSign size={18} /> },
    { label: "Usuários", path: "/usuarios", icon: <User size={18}/>}
  ];

  // ✅ Classes base do sublinhado (cor do 'after' alterada)
  const linkBaseClasses = `
    flex items-center gap-3 px-4 py-2 rounded-md transition-all duration-200 relative
    after:content-[''] after:absolute after:left-4 after:right-4 after:bottom-1.5 
    after:h-[1.5px] after:bg-[#e30613] after:origin-left // ✅ Cor do sublinhado
    after:transition-transform after:duration-300 after:ease-out
  `;

  return (
    // ✅ Fundo branco, cor de texto base alterada para um cinza escuro
    <aside className="w-64 bg-white text-gray-700 flex flex-col fixed h-screen border-r border-gray-200">
      
      {/* Cabeçalho */}
      {/* ✅ Cor do texto do título e borda alterados */}
      <div className="p-4 text-2xl font-bold border-b border-gray-200 tracking-wide text-[#e30613]">
        Oppus Admin
      </div>

      {/* Navegação */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `
               ${linkBaseClasses} // Importa as classes base do sublinhado
               ${
                 isActive
                   // ✅ Ativo: Texto vermelho, bold, sublinhado visível
                   ? "text-[#e30613] font-semibold after:scale-x-100" 
                   // ✅ Inativo: Texto cinza, sublinhado aparece no hover e texto fica vermelho
                   : "text-gray-600 hover:text-[#e30613] after:scale-x-0 hover:after:scale-x-100"
               }
              `
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Rodapé / Logout */}
      {/* ✅ Cor da borda ajustada */}
      <div className="p-4 border-t border-gray-200">
        <button
          onClick={logout}
          className={`
            ${linkBaseClasses} 
            w-full text-left text-gray-600 hover:text-[#e30613] 
            after:scale-x-0 hover:after:scale-x-100
          `}
        >
          <LogOut size={18} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;