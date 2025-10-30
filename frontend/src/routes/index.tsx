import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/Auth/useAuth';
import LoginPage from '../pages/Auth/LoginPage';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import { ToastContainer } from 'react-toastify';
import ClientesPage from '@/pages/Admin/Clientes';
import FornecedoresPage from '@/pages/Admin/Fornecedores';
import PromotorasPage from '@/pages/Admin/Promotoras';
import UsuariosPage from '@/pages/Admin/Usuarios';
import EventosPage from '@/pages/Admin/Eventos';
import NovoEventoPage from '@/pages/Admin/Eventos/novo';
import EditarEventoPage from '@/pages/Admin/Eventos/[id]/editar';
import OrcamentosPage from '@/pages/Admin/Orcamentos';

// Crie componentes de página de exemplo para as rotas
const DashboardPage = () => <div><h1>Dashboard</h1></div>;
//const EventosPage = () => <div><h1>Eventos</h1></div>;
const PromotoraDashboardPage = () => <div><h1>Dashboard da Promotora</h1></div>;
const EmDesenvolvimentoPage = () => <div className='p-6 text-4x1 text-bold'><title>Página em Desenvolvimento</title><h1>Página em Desenvolvimento ou Manutenção</h1></div>
const UnauthorizedPage = () => <div><h1>Acesso Negado</h1></div>;


const AppRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  return (
    <>
    <Routes>
      {/* Rota de Login (Pública) */}
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Rotas Protegidas para Administradores */}
      <Route element={<ProtectedRoute allowedUserType="admin" />}>
        <Route element={<AdminLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<EmDesenvolvimentoPage />} />
          <Route path="/orcamentos" element={<OrcamentosPage />} />
          <Route path="/eventos" element={<EventosPage />} />
          <Route path="/eventos/novo" element={<NovoEventoPage />} />
          <Route path="/eventos/:id/editar" element={<EditarEventoPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/fornecedores" element={<FornecedoresPage />} />
          <Route path="/promotoras" element={<PromotorasPage />} />
          <Route path="/financeiro" element={<EmDesenvolvimentoPage />} />
          <Route path="/usuarios" element={<UsuariosPage />} />
          <Route path="/formularios" element={<EmDesenvolvimentoPage />} />
        </Route>
      </Route>
      
      {/* Rotas Protegidas para Promotoras */}
      <Route element={<ProtectedRoute allowedUserType="promotora" />}>
        {/* Você pode criar um PromotoraLayout aqui se precisar */}
        <Route path="/promotora/dashboard" element={<PromotoraDashboardPage />} />
        {/* Adicione outras rotas da promotora aqui */}
      </Route>

      {/* Rota para redirecionar caso nenhuma outra corresponda */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>

    <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
    </>
  );
};

export default AppRoutes;