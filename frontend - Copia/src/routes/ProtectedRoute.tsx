import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/Auth/useAuth';

interface ProtectedRouteProps {
  allowedUserType?: 'admin' | 'promotora';
  redirectPath?: string;
}

const ProtectedRoute = ({ 
  allowedUserType, 
  redirectPath = '/login' 
}: ProtectedRouteProps) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  // Agora só roda DEPOIS que isLoading é false
  if (!isAuthenticated) {
    // <-- (MUDANÇA) Usa o redirectPath dinâmico
    return <Navigate to={redirectPath} replace />;
  }
  
  // Agora só roda DEPOIS que isLoading é false e o 'user' está populado
  if (allowedUserType && user?.userType !== allowedUserType) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;