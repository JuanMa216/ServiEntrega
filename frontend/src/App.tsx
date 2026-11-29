import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { AppLayout } from './components/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AuditoriaPage } from './pages/admin/AuditoriaPage';
import { EmpleadosPage } from './pages/admin/EmpleadosPage';
import { SedesPage } from './pages/admin/SedesPage';
import { TarifasPage } from './pages/admin/TarifasPage';
import { MisEnviosPage } from './pages/cliente/MisEnviosPage';
import { BandejaOperacionPage } from './pages/operacion/BandejaOperacionPage';
import { ClientesPage } from './pages/operacion/ClientesPage';
import { NuevoEnvioPage } from './pages/operacion/NuevoEnvioPage';
import { DetalleEnvioPage } from './pages/shared/DetalleEnvioPage';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { getDefaultRouteForRole } from './utils/format';

function RootRedirect() {
  const { isAuthenticated, isInitializing, user } = useAuth();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDefaultRouteForRole(user.rol)} replace />;
  }

  return <Navigate to="/login" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Únicas rutas públicas */}
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Portal Cliente */}
        <Route element={<ProtectedRoute allowedRoles={['CLIENTE']} />}>
          <Route element={<AppLayout />}>
            <Route path="/cliente/mis-envios" element={<MisEnviosPage />} />
          </Route>
        </Route>

        {/* Detalle compartido bajo /cliente/envios/:numeroGuia */}
        <Route element={<ProtectedRoute allowedRoles={['CLIENTE', 'EMPLEADO', 'ADMINISTRADOR']} />}>
          <Route element={<AppLayout />}>
            <Route path="/cliente/envios/:numeroGuia" element={<DetalleEnvioPage />} />
          </Route>
        </Route>

        {/* Portal Operación (Empleado y Administrador) */}
        <Route element={<ProtectedRoute allowedRoles={['EMPLEADO', 'ADMINISTRADOR']} />}>
          <Route element={<AppLayout />}>
            <Route path="/operacion/bandeja" element={<BandejaOperacionPage />} />
            <Route path="/operacion/nuevo-envio" element={<NuevoEnvioPage />} />
            <Route path="/operacion/clientes" element={<ClientesPage />} />
            <Route path="/operacion/envios/:numeroGuia" element={<DetalleEnvioPage />} />
          </Route>
        </Route>

        {/* Portal Administrador */}
        <Route element={<ProtectedRoute allowedRoles={['ADMINISTRADOR']} />}>
          <Route element={<AppLayout />}>
            <Route path="/admin/auditoria" element={<AuditoriaPage />} />
            <Route path="/admin/sedes" element={<SedesPage />} />
            <Route path="/admin/empleados" element={<EmpleadosPage />} />
            <Route path="/admin/tarifas" element={<TarifasPage />} />
            <Route path="/admin/envios/:numeroGuia" element={<DetalleEnvioPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
