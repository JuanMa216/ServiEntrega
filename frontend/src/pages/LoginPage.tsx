import { Eye, EyeOff, Loader2, Lock, Package, ShieldCheck, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { getDefaultRouteForRole } from '../utils/format';

export function LoginPage() {
  const { isAuthenticated, isInitializing, user, login } = useAuth();
  const navigate = useNavigate();

  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  return (
    <div
      className="flex min-h-screen flex-col justify-between bg-[#121215] text-[#f4f4f5]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.08), transparent 55%)',
      }}
    >
      {/* Barra superior */}
      <header className="border-b border-[#27272a]/80 bg-[#121215]/90 px-6 py-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#10b981] shadow-[0_0_0_2px_rgba(16,185,129,0.2)]" />
            <span className="font-medium text-[#e4e4e7]">Servicios Operativos: Normal</span>
            <span className="text-[#3f3f46]">|</span>
            <span className="font-mono text-[11px] text-[#a1a1aa]">Portal Central</span>
          </div>
          <div className="hidden items-center gap-2 font-mono text-[11px] text-[#a1a1aa] sm:flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10b981]" />
            <span>Acceso Autenticado</span>
          </div>
        </div>
      </header>

      {/* Contenido central */}
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-[7px] border border-[#10b981]/40 bg-[#18181b] shadow-inner">
              <div className="absolute inset-0 rounded-[7px] bg-[#10b981]/10 blur-[4px]" />
              <Package className="relative h-6 w-6 text-[#10b981]" />
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <h1 className="text-xl font-bold tracking-tight text-[#f4f4f5]">ServiEntrega</h1>
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981] shadow-[0_1px_2px_rgba(16,185,129,0.5)]" />
            </div>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[1.1px] text-[#a1a1aa]">
              TRAZABILIDAD &amp; OPERACIONES LOGÍSTICAS
            </p>
          </div>

          <div className="rounded-[7px] border border-[#27272a] bg-[#18181b] p-7 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.6)] sm:p-8">
            <div className="mb-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#f4f4f5]">
                Iniciar sesión en la plataforma
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#a1a1aa]">
                Acceso unificado para clientes registrados, personal operativo y administración
                central.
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
                <label
                  htmlFor="identificador"
                  className="block text-xs font-medium text-[#d4d4d8]"
                >
                  Correo electrónico o DNI / NIT
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
                  <input
                    id="identificador"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="ej. usuario@correo.com o documento"
                    value={identificador}
                    onChange={(e) => setIdentificador(e.target.value)}
                    className="w-full rounded-[6px] border border-[#27272a] bg-[#121215] py-2.5 pl-9 pr-3 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-[#d4d4d8]">
                  Contraseña
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-[6px] border border-[#27272a] bg-[#121215] py-2.5 pl-9 pr-20 font-mono text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-[#a1a1aa] hover:text-[#f4f4f5]"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Ocultar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Mostrar
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end pt-1">
                <span className="inline-flex items-center gap-1.5 rounded border border-[#3f3f46] bg-[#121215] px-2 py-0.5 font-mono text-[10px] text-[#d4d4d8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                  RLS Activo
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#0e0e11] shadow-[0_4px_6px_-1px_rgba(16,185,129,0.15)] transition-colors hover:bg-[#34d399] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Ingresar al sistema
              </button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#27272a]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#18181b] px-2 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                  O
                </span>
              </div>
            </div>

            <div className="text-center text-xs">
              <span className="text-[#a1a1aa]">¿Eres cliente nuevo? </span>
              <Link to="/registro" className="font-medium text-[#10b981] hover:text-[#34d399]">
                Crear cuenta de cliente
              </Link>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-[6px] border border-[#27272a]/80 bg-[#121215] p-3 text-[11px] leading-relaxed text-[#a1a1aa]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" />
              <span>
                <strong className="font-medium text-[#e4e4e7]">
                  Plataforma oficial certificada.
                </strong>{' '}
                Todas las consultas de guías y envíos están protegidas por autenticación y control
                de acceso a nivel de fila (RLS).
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Pie de página */}
      <footer className="border-t border-[#27272a]/80 bg-[#121215]/90 px-6 py-4 text-xs text-[#a1a1aa]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <span>ServiEntrega S.A. © 2026. Sistema de Trazabilidad Logística.</span>
          <span className="font-mono text-[11px] text-[#71717a]">
            Seguridad RBAC • PostgreSQL RLS
          </span>
        </div>
      </footer>
    </div>
  );
}
