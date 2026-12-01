import { ArrowLeft, CheckCircle2, Loader2, Package, ShieldCheck, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { authApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { getDefaultRouteForRole } from '../utils/format';

export function RegisterPage() {
  const { isAuthenticated, isInitializing, user } = useAuth();

  const [dniNit, setDniNit] = useState('');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ message: string; dni_nit: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isInitializing && isAuthenticated && user) {
    return <Navigate to={getDefaultRouteForRole(user.rol)} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authApi.register({
        dni_nit: dniNit.trim(),
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        telefono: telefono.trim(),
        correo: correo.trim(),
        direccion_residencia: direccion.trim(),
        password,
      });
      setSuccessInfo(result);
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'No fue posible completar el registro.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col justify-between bg-[#121215] text-[#f4f4f5]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 40%, rgba(16, 185, 129, 0.08), transparent 55%)',
      }}
    >
      <header className="border-b border-[#27272a]/80 bg-[#121215]/90 px-6 py-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#10b981] shadow-[0_0_0_2px_rgba(16,185,129,0.2)]" />
            <span className="font-medium text-[#e4e4e7]">Servicios Operativos: Normal</span>
            <span className="text-[#3f3f46]">|</span>
            <span className="font-mono text-[11px] text-[#a1a1aa]">Registro de Clientes</span>
          </div>
          <div className="hidden items-center gap-2 font-mono text-[11px] text-[#a1a1aa] sm:flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10b981]" />
            <span>Alta Segura</span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-[7px] border border-[#10b981]/40 bg-[#18181b]">
              <Package className="h-6 w-6 text-[#10b981]" />
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <h1 className="text-xl font-bold tracking-tight text-[#f4f4f5]">
                Registro de Cliente
              </h1>
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
            </div>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[1px] text-[#a1a1aa]">
              CONSULTA DE GUÍAS Y ENCOMIENDAS
            </p>
          </div>

          <div className="rounded-[7px] border border-[#27272a] bg-[#18181b] p-6 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.6)] sm:p-8">
            {successInfo ? (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#10b981]/40 bg-[#10b981]/15 text-[#34d399]">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-semibold text-[#f4f4f5]">{successInfo.message}</h2>
                <p className="text-xs leading-relaxed text-[#a1a1aa]">
                  Tu cuenta quedó asociada al documento{' '}
                  <span className="font-mono font-semibold text-[#34d399]">
                    {successInfo.dni_nit}
                  </span>
                  . Ya puedes iniciar sesión con tu correo o DNI/NIT.
                </p>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-[6px] bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#0e0e11] hover:bg-[#34d399]"
                >
                  Ir a iniciar sesión
                </Link>
              </div>
            ) : (
              <>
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#d4d4d8]">
                        DNI / Cédula / NIT
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={20}
                        placeholder="3000000001"
                        value={dniNit}
                        onChange={(e) => setDniNit(e.target.value)}
                        className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 font-mono text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#d4d4d8]">
                        Teléfono de contacto
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={30}
                        placeholder="3150001122"
                        value={telefono}
                        onChange={(e) => setTelefono(e.target.value)}
                        className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 font-mono text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#d4d4d8]">Nombres</label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Juan"
                        value={nombres}
                        onChange={(e) => setNombres(e.target.value)}
                        className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#d4d4d8]">Apellidos</label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Pérez Gómez"
                        value={apellidos}
                        onChange={(e) => setApellidos(e.target.value)}
                        className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#d4d4d8]">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={150}
                      placeholder="juan.perez@correo.com"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#d4d4d8]">
                      Dirección de residencia
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      placeholder="Cra 10 # 20-30, Bogotá"
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#d4d4d8]">
                        Contraseña (mín. 6 caracteres)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        maxLength={100}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 font-mono text-sm text-[#f4f4f5] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#d4d4d8]">
                        Confirmar contraseña
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        maxLength={100}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-[6px] border border-[#27272a] bg-[#121215] px-3 py-2 font-mono text-sm text-[#f4f4f5] focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#0e0e11] shadow-sm transition-colors hover:bg-[#34d399] disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    Registrarme como cliente
                  </button>
                </form>

                <div className="mt-5 border-t border-[#27272a] pt-4 text-center">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1aa] hover:text-[#10b981]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Volver al inicio de sesión
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-[#27272a]/80 bg-[#121215]/90 px-6 py-4 text-xs text-[#a1a1aa]">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span>ServiEntrega S.A. © 2026.</span>
          <span className="font-mono text-[11px] text-[#71717a]">Registro de Clientes</span>
        </div>
      </footer>
    </div>
  );
}
