import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ClipboardList,
  Eye,
  Loader2,
  MessageSquarePlus,
  PlusCircle,
  Search,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/client';
import { enviosApi } from '../../api/endpoints';
import {
  ESTADOS_ENVIO,
  type AuditoriaEnvioRow,
  type EstadoEnvio,
  type OperacionEnvioRow,
} from '../../api/types';
import { EstadoBadge, ModalidadBadge } from '../../components/EstadoBadge';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { formatCurrency, formatDateTime, getNextEstado } from '../../utils/format';

type BandejaRow = OperacionEnvioRow & Partial<AuditoriaEnvioRow>;

export function BandejaOperacionPage() {
  const queryClient = useQueryClient();

  const [estadoFiltro, setEstadoFiltro] = useState<EstadoEnvio | ''>('');
  const [searchText, setSearchText] = useState('');

  const [selectedEnvio, setSelectedEnvio] = useState<BandejaRow | null>(null);
  const [modalMode, setModalMode] = useState<'AVANZAR' | 'NOVEDAD' | null>(null);
  const [observacion, setObservacion] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [modalError, setModalError] = useState<string | null>(null);

  const enviosQuery = useQuery({
    queryKey: ['operacion-envios', estadoFiltro, searchText],
    queryFn: () =>
      enviosApi.listOperacion({
        estado: estadoFiltro || undefined,
        search: searchText.trim() || undefined,
      }),
  });

  const updateEstadoMutation = useMutation({
    mutationFn: ({
      numeroGuia,
      estado,
      obs,
    }: {
      numeroGuia: string;
      estado: EstadoEnvio;
      obs?: string;
    }) => enviosApi.updateEstado(numeroGuia, { estado, observacion: obs }),
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        message: `Guía ${updated.numero_guia} actualizada a "${updated.estado_actual}".`,
      });
      setSelectedEnvio(null);
      setModalMode(null);
      setObservacion('');
      setModalError(null);
      queryClient.invalidateQueries({ queryKey: ['operacion-envios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria-envios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['cliente-envios'] });
    },
    onError: (err) => {
      setModalError(extractErrorMessage(err));
    },
  });

  const openModal = (envio: BandejaRow, mode: 'AVANZAR' | 'NOVEDAD') => {
    setSelectedEnvio(envio);
    setModalMode(mode);
    setObservacion('');
    setModalError(null);
  };

  const handleConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEnvio || !modalMode) return;

    if (modalMode === 'AVANZAR') {
      const next = getNextEstado(selectedEnvio.estado_actual);
      if (!next) return;
      updateEstadoMutation.mutate({
        numeroGuia: selectedEnvio.numero_guia,
        estado: next,
        obs: observacion.trim() || undefined,
      });
      return;
    }

    if (!observacion.trim()) {
      setModalError('La observación de novedad es obligatoria.');
      return;
    }

    updateEstadoMutation.mutate({
      numeroGuia: selectedEnvio.numero_guia,
      estado: selectedEnvio.estado_actual,
      obs: observacion.trim(),
    });
  };

  const envios = (enviosQuery.data ?? []) as BandejaRow[];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bandeja Operativa (FIFO)</h1>
          <p className="mt-1 text-sm text-slate-500">
            Encomiendas ordenadas por fecha de admisión para despacho, tránsito y entrega.
          </p>
        </div>

        <Link
          to="/operacion/nuevo-envio"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          Admitir nuevo envío
        </Link>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Filtros */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar por guía, cliente, ciudad o sede..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="estado-op" className="text-xs font-semibold text-slate-600">
              Estado:
            </label>
            <select
              id="estado-op"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value as EstadoEnvio | '')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Todos los estados</option>
              {ESTADOS_ENVIO.map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {enviosQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(enviosQuery.error, 'Error cargando bandeja operativa.')}
        />
      )}

      {enviosQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : envios.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No hay envíos visibles para tu sede o filtros actuales
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Guía / Admisión (FIFO)</th>
                  <th className="px-4 py-3.5">Actores / Destino</th>
                  <th className="px-4 py-3.5">Sede origen → actual</th>
                  <th className="px-4 py-3.5">Modalidad &amp; Flete</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5 text-right">Acciones operativas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {envios.map((envio) => {
                  const nextEstado = getNextEstado(envio.estado_actual);
                  const sedeOrigen = envio.sede_origen_nombre ?? envio.sede_origen ?? '—';
                  const sedeActual = envio.sede_actual_nombre ?? envio.sede_actual ?? '—';
                  const sedeDestino = envio.sede_destino_nombre ?? envio.sede_destino;

                  return (
                    <tr key={envio.numero_guia} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/operacion/envios/${encodeURIComponent(envio.numero_guia)}`}
                          className="font-mono text-xs font-bold text-blue-700 hover:underline"
                        >
                          {envio.numero_guia}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateTime(envio.fecha_admision)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        {envio.remitente_nombre ? (
                          <>
                            <p className="font-medium text-slate-900">
                              De: {envio.remitente_nombre}
                            </p>
                            <p className="text-slate-600">Para: {envio.destinatario_nombre}</p>
                            <p className="text-[11px] text-slate-500">
                              {envio.ciudad_destino || sedeDestino || ''}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-medium text-slate-900">
                              Admisión: {envio.empleado_admision_nombre ?? '—'}
                            </p>
                            <p className="text-slate-500">
                              Act.: {envio.empleado_actualizacion_nombre ?? '—'}
                            </p>
                          </>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <p className="text-slate-600">{sedeOrigen}</p>
                        <p className="font-semibold text-blue-700">→ {sedeActual}</p>
                      </td>

                      <td className="px-4 py-3.5">
                        <ModalidadBadge modalidad={envio.modalidad_entrega} />
                        <p className="mt-1 text-xs font-bold text-slate-800">
                          {formatCurrency(envio.costo_total)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <EstadoBadge estado={envio.estado_actual} />
                        {envio.observacion_estado && (
                          <p
                            className="mt-1 max-w-[200px] truncate text-[11px] text-slate-500"
                            title={envio.observacion_estado}
                          >
                            {envio.observacion_estado}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/operacion/envios/${encodeURIComponent(envio.numero_guia)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            title="Ver detalle"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ver
                          </Link>

                          {nextEstado && (
                            <>
                              <button
                                type="button"
                                onClick={() => openModal(envio, 'NOVEDAD')}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                title="Registrar novedad en el estado actual"
                              >
                                <MessageSquarePlus className="h-3.5 w-3.5" />
                                Novedad
                              </button>
                              <button
                                type="button"
                                onClick={() => openModal(envio, 'AVANZAR')}
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                {nextEstado}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de transición / novedad */}
      {modalMode && selectedEnvio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              {modalMode === 'AVANZAR'
                ? `Avanzar a "${getNextEstado(selectedEnvio.estado_actual)}"`
                : `Registrar novedad en "${selectedEnvio.estado_actual}"`}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Guía{' '}
              <span className="font-mono font-semibold text-slate-800">
                {selectedEnvio.numero_guia}
              </span>
            </p>

            {modalError && (
              <div className="mt-3">
                <FeedbackBanner
                  type="error"
                  message={modalError}
                  onDismiss={() => setModalError(null)}
                />
              </div>
            )}

            <form onSubmit={handleConfirm} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {modalMode === 'NOVEDAD'
                    ? 'Observación de novedad (obligatoria)'
                    : 'Observación operativa (opcional)'}
                </label>
                <textarea
                  rows={3}
                  required={modalMode === 'NOVEDAD'}
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  placeholder="Describe el movimiento o novedad registrada en sede..."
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
                  Guardar cambio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
