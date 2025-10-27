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

  return (
    <aside className="w-64 bg-gray-800 text-white flex flex-col fixed h-screen">
      {/* Cabeçalho */}
      <div className="p-4 text-2xl font-bold border-b border-gray-700 tracking-wide">
        Oppus Admin
      </div>

      {/* Navegação */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2 rounded-md transition-all duration-200 ${
                isActive
                  ? "bg-gray-700 text-white font-semibold"
                  : "text-gray-300 hover:bg-gray-700 hover:text-white"
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Rodapé / Logout */}
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full text-left px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
        >
          <LogOut size={18} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
