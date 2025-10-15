import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/Auth/useAuth';

interface ProtectedRouteProps {
  allowedUserType?: 'admin' | 'promotora';
}

const ProtectedRoute = ({ allowedUserType }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuth();

  // 1. Verifica se o usuário está autenticado
  if (!isAuthenticated) {
    // Se não estiver, redireciona para a página de login
    return <Navigate to="/login" replace />;
  }
  
  // 2. Opcional: Verifica se o tipo de usuário tem permissão para acessar a rota
  if (allowedUserType && user?.userType !== allowedUserType) {
    // Se o tipo de usuário for errado (ex: promotora tentando acessar rota de admin), redireciona
    return <Navigate to="/unauthorized" replace />; // Ou para uma página de "não autorizado"
  }

  // 3. Se estiver tudo certo, renderiza o conteúdo da rota (usando <Outlet>)
  return <Outlet />;
};

export default ProtectedRoute;