import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  Eye,
  Loader2,
  MessageSquarePlus,
  PackageCheck,
  PlusCircle,
  Search,
  Truck,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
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

  const metrics = useMemo(() => {
    return {
      admitidos: envios.filter((e) => e.estado_actual === 'Admitido').length,
      transito: envios.filter((e) => e.estado_actual === 'En tránsito').length,
      reparto: envios.filter((e) => e.estado_actual === 'En reparto').length,
      entregados: envios.filter((e) => e.estado_actual === 'Entregado').length,
    };
  }, [envios]);

  return (
    <div className="space-y-5">
      {/* Banner operativo */}
      <div className="flex flex-col justify-between gap-4 rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0d0e15]">
            Bandeja Operativa
          </h1>
          <p className="mt-1 text-xs text-[#52525b] sm:text-sm">
            Encomiendas ordenadas cronológicamente por fecha de admisión para despacho,
            transferencia de ruta y entrega final.
          </p>
        </div>

        <Link
          to="/operacion/nuevo-envio"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-[#10b981] px-4 py-2.5 text-xs font-semibold text-[#0d0e15] shadow-[0_0_8px_rgba(16,185,129,0.2)] transition-colors hover:bg-[#34d399]"
        >
          <PlusCircle className="h-4 w-4" />
          Admitir nuevo envío
        </Link>
      </div>

      {/* KPIs de estado FIFO */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              Admitidos (Cola FIFO)
            </span>
            <Clock className="h-4 w-4 text-[#059669]" />
          </div>
          <p className="mt-1 font-mono text-3xl font-bold text-[#059669]">{metrics.admitidos}</p>
        </div>

        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              En tránsito
            </span>
            <Truck className="h-4 w-4 text-[#18181b]" />
          </div>
          <p className="mt-1 font-mono text-3xl font-bold text-[#18181b]">{metrics.transito}</p>
        </div>

        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              En reparto
            </span>
            <PackageCheck className="h-4 w-4 text-[#0f766e]" />
          </div>
          <p className="mt-1 font-mono text-3xl font-bold text-[#0f766e]">{metrics.reparto}</p>
        </div>

        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-3.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              Entregados
            </span>
            <ClipboardList className="h-4 w-4 text-[#10b981]" />
          </div>
          <p className="mt-1 font-mono text-3xl font-bold text-[#10b981]">{metrics.entregados}</p>
        </div>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Filtros */}
      <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-3.5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar por guía, cliente, ciudad o sede..."
              className="w-full rounded-sm border border-[#d6d3cb] bg-[#faf8f2] py-2 pl-9 pr-3 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="estado-op"
              className="font-mono text-[11px] font-semibold uppercase text-[#52525b]"
            >
              Estado:
            </label>
            <select
              id="estado-op"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value as EstadoEnvio | '')}
              className="rounded-sm border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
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
        <div className="flex items-center justify-center rounded-sm border border-[#e8e5df] bg-[#fffdf9] py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#10b981]" />
        </div>
      ) : envios.length === 0 ? (
        <div className="rounded-sm border border-dashed border-[#d6d3cb] bg-[#fffdf9] py-14 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-[#a1a1aa]" />
          <p className="mt-3 text-sm font-semibold text-[#27272a]">
            No hay envíos visibles para tu sede o filtros actuales
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-sm border border-[#e8e5df] bg-[#fffdf9] shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#e8e5df] text-left text-sm">
              <thead className="bg-[#faf8f2] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
                <tr>
                  <th className="px-4 py-3.5">Guía / Admisión (FIFO)</th>
                  <th className="px-4 py-3.5">Actores / Destino</th>
                  <th className="px-4 py-3.5">Sede origen → actual</th>
                  <th className="px-4 py-3.5">Modalidad &amp; Flete</th>
                  <th className="px-4 py-3.5">Estado operativo</th>
                  <th className="px-4 py-3.5 text-right">Acciones operativas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede6]">
                {envios.map((envio, idx) => {
                  const nextEstado = getNextEstado(envio.estado_actual);
                  const sedeOrigen = envio.sede_origen_nombre ?? envio.sede_origen ?? '—';
                  const sedeActual = envio.sede_actual_nombre ?? envio.sede_actual ?? '—';
                  const sedeDestino = envio.sede_destino_nombre ?? envio.sede_destino;

                  return (
                    <tr key={envio.numero_guia} className="hover:bg-[#faf8f2]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/operacion/envios/${encodeURIComponent(envio.numero_guia)}`}
                            className="font-mono text-xs font-bold text-[#059669] hover:underline"
                          >
                            {envio.numero_guia}
                          </Link>
                          <span className="rounded-sm bg-[#efece3] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#52525b]">
                            #{idx + 1}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[#71717a]">
                          {formatDateTime(envio.fecha_admision)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        {envio.remitente_nombre ? (
                          <>
                            <p className="font-semibold text-[#0d0e15]">
                              De: {envio.remitente_nombre}
                            </p>
                            <p className="text-[#52525b]">Para: {envio.destinatario_nombre}</p>
                            <p className="text-[11px] text-[#71717a]">
                              {envio.ciudad_destino || sedeDestino || ''}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-semibold text-[#0d0e15]">
                              Admisión: {envio.empleado_admision_nombre ?? '—'}
                            </p>
                            <p className="text-[#52525b]">
                              Act.: {envio.empleado_actualizacion_nombre ?? '—'}
                            </p>
                          </>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <p className="text-[#52525b]">{sedeOrigen}</p>
                        <p className="font-semibold text-[#059669]">→ {sedeActual}</p>
                      </td>

                      <td className="px-4 py-3.5">
                        <ModalidadBadge modalidad={envio.modalidad_entrega} />
                        <p className="mt-1 font-mono text-xs font-bold text-[#0d0e15]">
                          {formatCurrency(envio.costo_total)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <EstadoBadge estado={envio.estado_actual} />
                        {envio.observacion_estado && (
                          <p
                            className="mt-1 max-w-[200px] truncate text-[11px] text-[#71717a]"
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
                            className="inline-flex items-center gap-1 rounded-sm border border-[#d6d3cb] bg-[#fffdf9] px-2.5 py-1.5 text-xs font-medium text-[#27272a] hover:bg-[#efece3]"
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
                                className="inline-flex items-center gap-1 rounded-sm border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                                title="Registrar novedad en el estado actual"
                              >
                                <MessageSquarePlus className="h-3.5 w-3.5" />
                                Novedad
                              </button>
                              <button
                                type="button"
                                onClick={() => openModal(envio, 'AVANZAR')}
                                className="inline-flex items-center gap-1 rounded-sm bg-[#10b981] px-2.5 py-1.5 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0e15]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#0d0e15]">
              {modalMode === 'AVANZAR'
                ? `Avanzar a "${getNextEstado(selectedEnvio.estado_actual)}"`
                : `Registrar novedad en "${selectedEnvio.estado_actual}"`}
            </h3>
            <p className="mt-1 text-xs text-[#71717a]">
              Guía{' '}
              <span className="font-mono font-semibold text-[#0d0e15]">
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
                <label className="block text-xs font-semibold text-[#27272a]">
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
                  className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-md border border-[#d6d3cb] px-4 py-2 text-xs font-semibold text-[#52525b] hover:bg-[#efece3]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updateEstadoMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399] disabled:opacity-60"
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
