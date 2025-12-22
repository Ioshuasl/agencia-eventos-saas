// src/routes/index.tsx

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
import PromotoraLoginPage from '../pages/Auth/PromotoraLoginPage';
import PromotoraAutoCadastroPage from '@/pages/Promotora/AutoCadastro/PromotoraAutoCadastroPage';
import FormularioPage from '@/pages/Admin/Formularios';
import PromotoraDashboardPage from '@/pages/Promotora/DashBoard';
import PromotoraEventoPage from '@/pages/Promotora/Evento/PromotoraEventoPage';
import PromotoraDiariaDetalhePage from '@/pages/Promotora/Diaria/PromotoraDiariaDetalhePage';
import LancamentosFinanceirosPage from '@/pages/Admin/Financeiro';
import ClienteAutoCadastroPage from '@/pages/Cliente/AutoCadastro/ClienteAutoCadastroPage';
import FornecedorAutoCadastroPage from '@/pages/Fornecedor/AutoCadastro/FornecedorAutoCadastroPage';
import { DashboardPage } from '@/pages/Admin/Dashboard_Temp';
import ConfiguracoesPage from '@/pages/Admin/Configuracoes';
import UniformesPage from '@/pages/Admin/Uniforme';

//const EmDesenvolvimentoPage = () => <div className='p-6 text-4x1 text-bold'><title>Página em Desenvolvimento</title><h1>Página em Desenvolvimento ou Manutenção</h1></div>
const UnauthorizedPage = () => <div><h1>Acesso Negado</h1></div>;


const AppRoutes = () => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  const LoginRedirect = () => {
    if (user?.userType === 'admin') {
      return <Navigate to="/dashboard" replace />;
    }
    if (user?.userType === 'promotora') {
      return <Navigate to="/promotora/dashboard" replace />;
    }
    return <Navigate to="/" replace />;
  };
  const RootRedirect = () => {
    if (user?.userType === 'admin') {
      return <Navigate to="/dashboard" replace />;
    }
    if (user?.userType === 'promotora') {
      return <Navigate to="/promotora/dashboard" replace />;
    }
    return <Navigate to="/login" replace />;
  };

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <LoginRedirect /> : <LoginPage />}
        />
        <Route
          path="/promotora/login"
          element={isAuthenticated ? <LoginRedirect /> : <PromotoraLoginPage />}
        />
        <Route
          path="/promotora/cadastrar"
          element={isAuthenticated ? <LoginRedirect /> : <PromotoraAutoCadastroPage />}
        />

        <Route 
          path="/cadastro-cliente" 
          element={isAuthenticated ? <LoginRedirect /> : <ClienteAutoCadastroPage />} 
        />
        <Route 
          path="/cadastro-fornecedor" 
          element={isAuthenticated ? <LoginRedirect /> : <FornecedorAutoCadastroPage />} 
        />

        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Rotas Protegidas para Administradores (Sem alteração) */}
        <Route element={<ProtectedRoute allowedUserType="admin" />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/orcamentos" element={<OrcamentosPage />} />
            <Route path="/eventos" element={<EventosPage />} />
            <Route path="/eventos/novo" element={<NovoEventoPage />} />
            <Route path="/eventos/:id/editar" element={<EditarEventoPage />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/fornecedores" element={<FornecedoresPage />} />
            <Route path="/promotoras" element={<PromotorasPage />} />
            <Route path='/uniformes' element={<UniformesPage/>} />
            <Route path="/financeiro" element={<LancamentosFinanceirosPage />} />
            <Route path="/usuarios" element={<UsuariosPage />} />
            <Route path="/formularios" element={<FormularioPage />} />
            <Route path="/config" element={<ConfiguracoesPage />} />
          </Route>
        </Route>

        {/* Rotas Protegidas para Promotoras (ALTERADO) */}
        <Route
          element={<ProtectedRoute
            allowedUserType="promotora"
            redirectPath="/promotora/login"
          />}
        >
          <Route path="/promotora/dashboard" element={<PromotoraDashboardPage />} />

          <Route path="/promotora/perfil" element={<PromotoraAutoCadastroPage />} />
          
          <Route 
            path="/promotora/eventos/:eventoId" 
            element={<PromotoraEventoPage />} 
          />

          <Route 
            path="/promotora/diaria/:diariaId" 
            element={<PromotoraDiariaDetalhePage />} 
          />
          
          {/* Adicione outras rotas da promotora aqui */}
        </Route>

        {/* Rota para redirecionar caso nenhuma outra corresponda (Sem alteração) */}
        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<RootRedirect />} />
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