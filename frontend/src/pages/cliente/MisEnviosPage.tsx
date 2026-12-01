import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Inbox,
  Loader2,
  Package,
  Search,
  Send,
  Truck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/client';
import { enviosApi } from '../../api/endpoints';
import { ESTADOS_ENVIO, type EstadoEnvio } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { CotizadorCard } from '../../components/CotizadorCard';
import { EstadoBadge, ModalidadBadge } from '../../components/EstadoBadge';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { formatDateTime } from '../../utils/format';

type TabFiltro = 'TODOS' | 'ENVIADOS' | 'POR_RECIBIR';

export function MisEnviosPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<TabFiltro>('TODOS');
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoEnvio | ''>('');
  const [searchText, setSearchText] = useState('');
  const [showCotizador, setShowCotizador] = useState(false);

  const enviosQuery = useQuery({
    queryKey: ['cliente-envios', estadoFiltro, searchText],
    queryFn: () =>
      enviosApi.listTracking({
        estado: estadoFiltro || undefined,
        search: searchText.trim() || undefined,
      }),
  });

  const envios = enviosQuery.data ?? [];

  const filteredEnvios = useMemo(() => {
    if (!user) return envios;
    if (tab === 'ENVIADOS') {
      return envios.filter((e) => e.dni_remitente === user.dni_nit);
    }
    if (tab === 'POR_RECIBIR') {
      return envios.filter((e) => e.dni_destinatario === user.dni_nit);
    }
    return envios;
  }, [envios, tab, user]);

  const counts = useMemo(() => {
    const activos = envios.filter((e) => e.estado_actual !== 'Entregado').length;
    const entregados = envios.filter((e) => e.estado_actual === 'Entregado').length;
    if (!user) {
      return { todos: envios.length, enviados: 0, porRecibir: 0, activos, entregados };
    }
    return {
      todos: envios.length,
      enviados: envios.filter((e) => e.dni_remitente === user.dni_nit).length,
      porRecibir: envios.filter((e) => e.dni_destinatario === user.dni_nit).length,
      activos,
      entregados,
    };
  }, [envios, user]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0d0e15] sm:text-3xl">
            Mis Envíos
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Rastreo y estado en tiempo real de tus encomiendas enviadas y por recibir en el
            territorio nacional.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCotizador((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-md bg-[#10b981] px-4 py-2.5 text-xs font-semibold text-[#0d0e15] shadow-sm transition-colors hover:bg-[#34d399]"
        >
          <Calculator className="h-4 w-4" />
          {showCotizador ? 'Ocultar cotizador' : 'Cotizar un envío'}
        </button>
      </div>

      {/* KPIs resumen */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
              ENVÍOS ACTIVOS
            </span>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0d0e15]">{counts.activos}</p>
            <p className="mt-0.5 text-xs font-medium text-[#059669]">En curso nacional</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#e8f8f1] text-[#059669]">
            <Truck className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
              ENTREGADOS
            </span>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0d0e15]">{counts.entregados}</p>
            <p className="mt-0.5 text-xs text-[#71717a]">Ciclo cerrado</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#efece3] text-[#27272a]">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
              TOTAL GUÍAS
            </span>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0d0e15]">{counts.todos}</p>
            <p className="mt-0.5 text-xs text-[#71717a]">
              {counts.enviados} enviados • {counts.porRecibir} por recibir
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#e8f8f1] text-[#059669]">
            <Package className="h-4 w-4" />
          </div>
        </div>
      </div>

      {showCotizador && <CotizadorCard />}

      {/* Pestañas y filtros */}
      <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex rounded-md border border-[#e8e5df] bg-[#f8f6f0] p-1">
            <button
              type="button"
              onClick={() => setTab('TODOS')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'TODOS'
                  ? 'bg-[#fffdf9] text-[#0d0e15] shadow-sm ring-1 ring-[#e8e5df]'
                  : 'text-[#52525b] hover:text-[#0d0e15]'
              }`}
            >
              <Package className="h-3.5 w-3.5 text-[#10b981]" />
              Todos ({counts.todos})
            </button>
            <button
              type="button"
              onClick={() => setTab('ENVIADOS')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'ENVIADOS'
                  ? 'bg-[#fffdf9] text-[#0d0e15] shadow-sm ring-1 ring-[#e8e5df]'
                  : 'text-[#52525b] hover:text-[#0d0e15]'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              Enviados por mí ({counts.enviados})
            </button>
            <button
              type="button"
              onClick={() => setTab('POR_RECIBIR')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'POR_RECIBIR'
                  ? 'bg-[#fffdf9] text-[#0d0e15] shadow-sm ring-1 ring-[#e8e5df]'
                  : 'text-[#52525b] hover:text-[#0d0e15]'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              Por recibir ({counts.porRecibir})
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar guía, persona o ciudad..."
                className="w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] py-2 pl-9 pr-3 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20 sm:w-64"
              />
            </div>

            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value as EstadoEnvio | '')}
              className="rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            >
              <option value="">Estado: Todos los estados</option>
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
          message={extractErrorMessage(enviosQuery.error, 'Error al cargar tus envíos.')}
        />
      )}

      {enviosQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-lg border border-[#e8e5df] bg-[#fffdf9] py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#10b981]" />
        </div>
      ) : filteredEnvios.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#d6d3cb] bg-[#fffdf9] py-14 text-center">
          <Package className="mx-auto h-10 w-10 text-[#a1a1aa]" />
          <p className="mt-3 text-sm font-semibold text-[#27272a]">
            No se encontraron envíos con los filtros actuales
          </p>
          <p className="mt-1 text-xs text-[#71717a]">
            Solo se muestran las guías donde figuras como remitente o destinatario.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#e8e5df] bg-[#fffdf9] shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#e8e5df] text-left text-sm">
              <thead className="bg-[#faf8f2] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
                <tr>
                  <th className="px-4 py-3.5">Guía</th>
                  <th className="px-4 py-3.5">Tipo / Rol</th>
                  <th className="px-4 py-3.5">Remitente y Destino</th>
                  <th className="px-4 py-3.5">Sede / Ubicación actual</th>
                  <th className="px-4 py-3.5">Modalidad &amp; Destino</th>
                  <th className="px-4 py-3.5">Estado de entrega</th>
                  <th className="px-4 py-3.5">Último evento</th>
                  <th className="px-4 py-3.5 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede6]">
                {filteredEnvios.map((envio) => {
                  const esRemitente = user?.dni_nit === envio.dni_remitente;
                  return (
                    <tr key={envio.numero_guia} className="hover:bg-[#faf8f2]">
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Link
                          to={`/cliente/envios/${encodeURIComponent(envio.numero_guia)}`}
                          className="inline-flex rounded border border-[#e8e5df] bg-[#f8f6f0] px-2.5 py-1 font-mono text-xs font-bold text-[#0d0e15] hover:border-[#10b981] hover:text-[#059669]"
                        >
                          {envio.numero_guia}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-xs font-medium ${
                            esRemitente
                              ? 'border-[#e8e5df] bg-[#fffdf9] text-[#27272a]'
                              : 'border-[#a7f3d0] bg-[#e8f8f1] text-[#065f46]'
                          }`}
                        >
                          {esRemitente ? 'Enviado' : 'Por recibir'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-[#0d0e15]">
                          De: {envio.remitente_nombre}
                        </p>
                        <p className="text-xs text-[#52525b]">
                          Para: {envio.destinatario_nombre}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-[#0d0e15]">
                          {envio.sede_actual_nombre}
                        </p>
                        <p className="text-[11px] text-[#71717a]">{envio.sede_actual_ciudad}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <ModalidadBadge modalidad={envio.modalidad_entrega} />
                        <p className="mt-1 text-xs text-[#52525b]">
                          {envio.modalidad_entrega === 'SUCURSAL' && envio.sede_destino_nombre
                            ? envio.sede_destino_nombre
                            : envio.ciudad_destino}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <EstadoBadge estado={envio.estado_actual} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[#52525b]">
                        {formatDateTime(envio.fecha_actualizacion)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          to={`/cliente/envios/${encodeURIComponent(envio.numero_guia)}`}
                          className="inline-flex items-center gap-1 rounded border border-[#d6d3cb] bg-[#fffdf9] px-2.5 py-1.5 text-xs font-semibold text-[#27272a] hover:border-[#10b981] hover:text-[#059669]"
                        >
                          Ver guía
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
