import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  FileText,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Package,
  Scale,
  User,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../../api/client';
import { enviosApi } from '../../api/endpoints';
import type { EstadoEnvio } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { EstadoBadge, ModalidadBadge } from '../../components/EstadoBadge';
import { EstadoStepper } from '../../components/EstadoStepper';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import {
  formatCurrency,
  formatDateTime,
  formatDecimal,
  getDefaultRouteForRole,
  getNextEstado,
} from '../../utils/format';

export function DetalleEnvioPage() {
  const { numeroGuia = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [modalMode, setModalMode] = useState<'AVANZAR' | 'NOVEDAD' | null>(null);
  const [observacion, setObservacion] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const envioQuery = useQuery({
    queryKey: ['envio-detalle', numeroGuia],
    queryFn: () => enviosApi.getByGuia(numeroGuia),
    enabled: Boolean(numeroGuia),
  });

  const updateEstadoMutation = useMutation({
    mutationFn: (payload: { estado: EstadoEnvio; observacion?: string }) =>
      enviosApi.updateEstado(numeroGuia, payload),
    onSuccess: (updated) => {
      setActionSuccess(
        `Guía ${updated.numero_guia} actualizada a estado "${updated.estado_actual}".`,
      );
      setActionError(null);
      setModalMode(null);
      setObservacion('');
      queryClient.invalidateQueries({ queryKey: ['envio-detalle', numeroGuia] });
      queryClient.invalidateQueries({ queryKey: ['operacion-envios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria-envios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['cliente-envios'] });
    },
    onError: (err) => {
      setActionError(extractErrorMessage(err));
    },
  });

  const envio = envioQuery.data;
  const canOperate =
    (user?.rol === 'EMPLEADO' || user?.rol === 'ADMINISTRADOR') &&
    envio &&
    envio.estado_actual !== 'Entregado';

  const nextEstado = envio ? getNextEstado(envio.estado_actual) : null;

  const handleOpenModal = (mode: 'AVANZAR' | 'NOVEDAD') => {
    setActionError(null);
    setObservacion('');
    setModalMode(mode);
  };

  const handleConfirmAction = (e: FormEvent) => {
    e.preventDefault();
    if (!envio) return;

    if (modalMode === 'AVANZAR' && nextEstado) {
      updateEstadoMutation.mutate({
        estado: nextEstado,
        observacion: observacion.trim() || undefined,
      });
    } else if (modalMode === 'NOVEDAD') {
      if (!observacion.trim()) {
        setActionError('Debes ingresar una observación para registrar una novedad.');
        return;
      }
      updateEstadoMutation.mutate({
        estado: envio.estado_actual,
        observacion: observacion.trim(),
      });
    }
  };

  const backTarget = user ? getDefaultRouteForRole(user.rol) : '/';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(backTarget)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al listado
        </button>

        {canOperate && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenModal('NOVEDAD')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <MessageSquarePlus className="h-4 w-4" />
              Registrar novedad
            </button>
            {nextEstado && (
              <button
                type="button"
                onClick={() => handleOpenModal('AVANZAR')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                Avanzar a {nextEstado}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {actionSuccess && (
        <FeedbackBanner
          type="success"
          message={actionSuccess}
          onDismiss={() => setActionSuccess(null)}
        />
      )}

      {envioQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : envioQuery.isError ? (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(
            envioQuery.error,
            'No fue posible cargar el detalle de la guía.',
          )}
        />
      ) : envio ? (
        <>
          {/* Encabezado y Stepper */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-mono text-2xl font-bold text-slate-900">
                    {envio.numero_guia}
                  </h1>
                  <EstadoBadge estado={envio.estado_actual} />
                  <ModalidadBadge modalidad={envio.modalidad_entrega} />
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Admitido: {formatDateTime(envio.fecha_admision)} • Última actualización:{' '}
                  {formatDateTime(envio.fecha_actualizacion)}
                </p>
              </div>

              {envio.costo_total !== undefined && (
                <div className="rounded-xl bg-slate-50 px-4 py-2.5 text-right ring-1 ring-slate-200">
                  <span className="block text-[11px] font-medium uppercase text-slate-500">
                    Costo total flete
                  </span>
                  <span className="text-xl font-bold text-emerald-700">
                    {formatCurrency(envio.costo_total)}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-6">
              <EstadoStepper estadoActual={envio.estado_actual} />
            </div>

            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-800">
                <FileText className="h-3.5 w-3.5" />
                Última observación operativa
              </p>
              <p className="mt-1 text-sm text-slate-800">
                {envio.observacion_estado || 'Sin observaciones adicionales.'}
              </p>
            </div>
          </div>

          {/* Grid de detalles */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Ruta y sedes */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Building2 className="h-4 w-4 text-blue-600" />
                Trazabilidad de sedes y destino
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Sede de origen</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {envio.sede_origen_nombre ?? envio.sede_origen ?? '—'}
                    {envio.sede_origen_ciudad ? ` (${envio.sede_origen_ciudad})` : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Sede actual</dt>
                  <dd className="text-right font-semibold text-blue-700">
                    {envio.sede_actual_nombre ?? envio.sede_actual ?? '—'}
                    {envio.sede_actual_ciudad ? ` (${envio.sede_actual_ciudad})` : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Modalidad de entrega</dt>
                  <dd className="font-medium text-slate-900">{envio.modalidad_entrega}</dd>
                </div>
                {(envio.sede_destino_nombre || envio.sede_destino) && (
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">Sede destino</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {envio.sede_destino_nombre ?? envio.sede_destino}
                    </dd>
                  </div>
                )}
                {(envio.direccion_destino || envio.ciudad_destino) && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      Dirección destino
                    </dt>
                    <dd className="text-right font-medium text-slate-900">
                      {envio.direccion_destino}
                      {envio.ciudad_destino ? ` — ${envio.ciudad_destino}` : ''}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Actores */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <User className="h-4 w-4 text-blue-600" />
                Actores involucrados
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                {envio.remitente_nombre && (
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">Remitente</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {envio.remitente_nombre}
                      {envio.dni_remitente && (
                        <span className="block font-mono text-xs text-slate-500">
                          {envio.dni_remitente}
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                {envio.destinatario_nombre && (
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">Destinatario</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {envio.destinatario_nombre}
                      {envio.dni_destinatario && (
                        <span className="block font-mono text-xs text-slate-500">
                          {envio.dni_destinatario}
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                {(envio.id_empleado_admision || envio.empleado_admision_nombre) && (
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">Empleado admisión</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {envio.empleado_admision_nombre ?? envio.id_empleado_admision}
                      {envio.empleado_admision_nombre && envio.id_empleado_admision && (
                        <span className="block font-mono text-xs text-slate-500">
                          {envio.id_empleado_admision}
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                {(envio.id_empleado_actualizacion || envio.empleado_actualizacion_nombre) && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Última actualización por</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {envio.empleado_actualizacion_nombre ?? envio.id_empleado_actualizacion}
                      {envio.empleado_actualizacion_nombre &&
                        envio.id_empleado_actualizacion && (
                          <span className="block font-mono text-xs text-slate-500">
                            {envio.id_empleado_actualizacion}
                          </span>
                        )}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Dimensiones y valores (visible para Operación / Admin) */}
          {(envio.peso_kg !== undefined || envio.valor_declarado !== undefined) && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Scale className="h-4 w-4 text-blue-600" />
                Características físicas y liquidación
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {envio.peso_kg !== undefined && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-xs text-slate-500">Peso real</span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatDecimal(envio.peso_kg, ' kg')}
                    </p>
                  </div>
                )}
                {envio.largo_cm !== undefined && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-xs text-slate-500">Largo</span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatDecimal(envio.largo_cm, ' cm')}
                    </p>
                  </div>
                )}
                {envio.ancho_cm !== undefined && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-xs text-slate-500">Ancho</span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatDecimal(envio.ancho_cm, ' cm')}
                    </p>
                  </div>
                )}
                {envio.alto_cm !== undefined && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-xs text-slate-500">Alto</span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatDecimal(envio.alto_cm, ' cm')}
                    </p>
                  </div>
                )}
                {envio.valor_declarado !== undefined && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <span className="text-xs text-slate-500">Valor declarado</span>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatCurrency(envio.valor_declarado)}
                    </p>
                  </div>
                )}
                {envio.costo_total !== undefined && (
                  <div className="rounded-lg bg-emerald-50 p-3">
                    <span className="text-xs text-emerald-700">Costo total</span>
                    <p className="mt-0.5 text-sm font-bold text-emerald-700">
                      {formatCurrency(envio.costo_total)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}

      {/* Modal de acción operativa */}
      {modalMode && envio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2.5">
              <Package className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'AVANZAR'
                  ? `Avanzar guía a "${nextEstado}"`
                  : `Registrar novedad en "${envio.estado_actual}"`}
              </h3>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Guía <span className="font-mono font-semibold">{envio.numero_guia}</span>
            </p>

            {actionError && (
              <div className="mt-3">
                <FeedbackBanner
                  type="error"
                  message={actionError}
                  onDismiss={() => setActionError(null)}
                />
              </div>
            )}

            <form onSubmit={handleConfirmAction} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {modalMode === 'NOVEDAD'
                    ? 'Observación de la novedad (obligatoria y distinta a la actual)'
                    : 'Observación operativa (opcional)'}
                </label>
                <textarea
                  rows={3}
                  required={modalMode === 'NOVEDAD'}
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  placeholder={
                    modalMode === 'NOVEDAD'
                      ? 'Ej. Dirección con novedad de acceso, reprogramado...'
                      : 'Ej. Recibido en centro logístico y despachado en ruta...'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updateEstadoMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {updateEstadoMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
