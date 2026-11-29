import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { AppRole } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { getDefaultRouteForRole } from '../utils/format';

interface ProtectedRouteProps {
  allowedRoles: readonly AppRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing, user } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm font-medium">Verificando sesión segura...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.rol)) {
    return <Navigate to={getDefaultRouteForRole(user.rol)} replace />;
  }

  return <Outlet />;
}
