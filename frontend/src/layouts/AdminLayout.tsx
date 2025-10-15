import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../hooks/Auth/useAuth';

// Este é o layout principal para a área administrativa.
const AdminLayout = () => {
  const { logout } = useAuth();

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Barra Lateral (Sidebar) */}
      <aside className="w-64 bg-gray-800 text-white flex flex-col">
        <div className="p-4 text-xl font-bold border-b border-gray-700">Oppus Admin</div>
        <nav className="flex-1 p-4 space-y-2">
          <Link to="/dashboard" className="block px-4 py-2 rounded hover:bg-gray-700">Dashboard</Link>
          <Link to="/eventos" className="block px-4 py-2 rounded hover:bg-gray-700">Eventos</Link>
          <Link to="/clientes" className="block px-4 py-2 rounded hover:bg-gray-700">Clientes</Link>
          <Link to="/promotoras" className="block px-4 py-2 rounded hover:bg-gray-700">Promotoras</Link>
          <Link to="/fornecedores" className="block px-4 py-2 rounded hover:bg-gray-700">Fornecedores</Link>
          <Link to="/financeiro" className="block px-4 py-2 rounded hover:bg-gray-700">Financeiro</Link>
          {/* Adicione outros links aqui */}
        </nav>
        <div className="p-4 border-t border-gray-700">
          <button onClick={logout} className="w-full text-left px-4 py-2 rounded hover:bg-red-700">
            Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal da Página */}
      <main className="flex-1 p-8 overflow-y-auto">
        <Outlet /> {/* O <Outlet> renderiza o componente da rota filha */}
      </main>
    </div>
  );
};

export default AdminLayout;