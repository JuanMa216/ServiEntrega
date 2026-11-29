import { ChevronDown, ChevronUp, KeyRound, Loader2, Lock, Package, ShieldAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { getDefaultRouteForRole } from '../utils/format';

interface DemoAccount {
  rol: string;
  nombre: string;
  identificador: string;
  detalle: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    rol: 'ADMIN',
    nombre: 'Laura Mendoza',
    identificador: 'admin@servientrega.local',
    detalle: 'DNI 1000000001 • Sede Bogotá',
  },
  {
    rol: 'EMPLEADO',
    nombre: 'Carlos Gómez',
    identificador: 'carlos.gomez@servientrega.local',
    detalle: 'DNI 1000000002 • Admisión Bogotá',
  },
  {
    rol: 'EMPLEADO',
    nombre: 'Mariana Salazar',
    identificador: 'mariana.salazar@servientrega.local',
    detalle: 'DNI 1000000003 • Tránsito Medellín',
  },
  {
    rol: 'EMPLEADO',
    nombre: 'Andrés Paredes',
    identificador: 'andres.paredes@servientrega.local',
    detalle: 'DNI 1000000004 • Entrega Cali',
  },
  {
    rol: 'CLIENTE',
    nombre: 'Mateo Vargas',
    identificador: 'mateo.vargas@correo.com',
    detalle: 'DNI 2000000001 • Remitente',
  },
  {
    rol: 'CLIENTE',
    nombre: 'Valentina Torres',
    identificador: 'valentina.torres@correo.com',
    detalle: 'DNI 2000000002 • Remitente/Dest.',
  },
  {
    rol: 'CLIENTE',
    nombre: 'Comercializadora Andina',
    identificador: 'despachos@andina.com.co',
    detalle: 'NIT 900123456-1 • Empresa',
  },
];

export function LoginPage() {
  const { isAuthenticated, isInitializing, user, login } = useAuth();
  const navigate = useNavigate();

  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDemo, setShowDemo] = useState(false);

  if (!isInitializing && isAuthenticated && user) {
    return <Navigate to={getDefaultRouteForRole(user.rol)} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const loggedUser = await login({ identificador: identificador.trim(), password });
      navigate(getDefaultRouteForRole(loggedUser.rol), { replace: true });
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'No fue posible iniciar sesión.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const applyDemoAccount = (account: DemoAccount) => {
    setIdentificador(account.identificador);
    setPassword('ClaveDemo2026*');
    setErrorMessage(null);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
            <Package className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">ServiEntrega</h1>
          <p className="mt-1 text-sm text-slate-300">
            Plataforma de Gestión Logística y Trazabilidad Segura
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/10 bg-white p-6 shadow-2xl sm:p-8">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">Iniciar sesión</h2>
            <p className="mt-1 text-xs text-slate-500">
              Ingresa con tu correo electrónico o número de DNI/NIT.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4">
              <FeedbackBanner
                type="error"
                message={errorMessage}
                onDismiss={() => setErrorMessage(null)}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="identificador" className="block text-xs font-semibold text-slate-700">
                Correo electrónico o DNI / NIT
              </label>
              <input
                id="identificador"
                type="text"
                required
                autoComplete="username"
                placeholder="ej. mateo.vargas@correo.com o 2000000001"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              Ingresar al sistema
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <span className="text-slate-500">¿Eres cliente nuevo?</span>
            <Link to="/registro" className="font-semibold text-blue-600 hover:text-blue-700">
              Crear cuenta de cliente
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span>
              Por seguridad y protección de datos (RLS), el seguimiento de guías requiere
              autenticación previa.
            </span>
          </div>
        </div>

        {/* Panel discreto de credenciales demo */}
        <div className="mt-4 rounded-xl border border-white/10 bg-slate-900/60 text-slate-200 backdrop-blur">
          <button
            type="button"
            onClick={() => setShowDemo((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-slate-300 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 text-amber-400" />
              Credenciales demo de prueba (contraseña: <code className="text-amber-300">ClaveDemo2026*</code>)
            </span>
            {showDemo ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showDemo && (
            <div className="border-t border-white/10 p-3">
              <p className="mb-2 text-[11px] text-slate-400">
                Haz clic en una cuenta para autocompletar el formulario:
              </p>
              <div className="grid gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.identificador}
                    type="button"
                    onClick={() => applyDemoAccount(acc)}
                    className="flex items-center justify-between rounded-lg bg-slate-800/80 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-700/80"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {acc.nombre}{' '}
                        <span className="font-normal text-slate-400">({acc.identificador})</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-400">{acc.detalle}</p>
                    </div>
                    <span className="ml-2 shrink-0 rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-300">
                      {acc.rol}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
