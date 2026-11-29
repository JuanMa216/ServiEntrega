import { ArrowLeft, CheckCircle2, Loader2, Package, UserPlus } from 'lucide-react';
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
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 px-4 py-10">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
            <Package className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
            Registro de Cliente
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Crea tu cuenta para consultar tus guías enviadas y por recibir
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/10 bg-white p-6 shadow-2xl sm:p-8">
          {successInfo ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">{successInfo.message}</h2>
              <p className="text-sm text-slate-600">
                Tu cuenta quedó asociada al documento{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {successInfo.dni_nit}
                </span>
                . Ya puedes iniciar sesión con tu correo o DNI/NIT.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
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
                    <label className="block text-xs font-semibold text-slate-700">
                      DNI / Cédula / NIT
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      placeholder="3000000001"
                      value={dniNit}
                      onChange={(e) => setDniNit(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Teléfono de contacto
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={30}
                      placeholder="3150001122"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Nombres</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Juan"
                      value={nombres}
                      onChange={(e) => setNombres(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Apellidos</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="Pérez Gómez"
                      value={apellidos}
                      onChange={(e) => setApellidos(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={150}
                    placeholder="juan.perez@correo.com"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Dirección de residencia
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Cra 10 # 20-30, Bogotá"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Contraseña (mín. 6 caracteres)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={100}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Confirmar contraseña
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      maxLength={100}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  Registrarme como cliente
                </button>
              </form>

              <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Volver al inicio de sesión
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
