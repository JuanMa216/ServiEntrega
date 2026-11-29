import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calculator, Inbox, Loader2, Package, Search, Send } from 'lucide-react';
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
    if (!user) return { todos: envios.length, enviados: 0, porRecibir: 0 };
    return {
      todos: envios.length,
      enviados: envios.filter((e) => e.dni_remitente === user.dni_nit).length,
      porRecibir: envios.filter((e) => e.dni_destinatario === user.dni_nit).length,
    };
  }, [envios, user]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mis Envíos</h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulta en tiempo real el estado de tus encomiendas enviadas y por recibir.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCotizador((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
        >
          <Calculator className="h-4 w-4" />
          {showCotizador ? 'Ocultar cotizador' : 'Cotizar un envío'}
        </button>
      </div>

      {showCotizador && <CotizadorCard />}

      {/* Pestañas y filtros */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('TODOS')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'TODOS'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Todos ({counts.todos})
            </button>
            <button
              type="button"
              onClick={() => setTab('ENVIADOS')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'ENVIADOS'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              Enviados ({counts.enviados})
            </button>
            <button
              type="button"
              onClick={() => setTab('POR_RECIBIR')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'POR_RECIBIR'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              Por recibir ({counts.porRecibir})
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar guía, persona o ciudad..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-64"
              />
            </div>

            <select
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
          message={extractErrorMessage(enviosQuery.error, 'Error al cargar tus envíos.')}
        />
      )}

      {enviosQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : filteredEnvios.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No se encontraron envíos con los filtros actuales
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Solo se muestran las guías donde figuras como remitente o destinatario.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Guía</th>
                  <th className="px-4 py-3.5">Rol</th>
                  <th className="px-4 py-3.5">Remitente / Destinatario</th>
                  <th className="px-4 py-3.5">Ubicación actual</th>
                  <th className="px-4 py-3.5">Modalidad &amp; Destino</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5">Último evento</th>
                  <th className="px-4 py-3.5 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEnvios.map((envio) => {
                  const esRemitente = user?.dni_nit === envio.dni_remitente;
                  return (
                    <tr key={envio.numero_guia} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-blue-700">
                        <Link
                          to={`/cliente/envios/${encodeURIComponent(envio.numero_guia)}`}
                          className="hover:underline"
                        >
                          {envio.numero_guia}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
                            esRemitente
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {esRemitente ? 'Enviado' : 'Por recibir'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-900">
                          De: {envio.remitente_nombre}
                        </p>
                        <p className="text-xs text-slate-500">
                          Para: {envio.destinatario_nombre}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-800">
                          {envio.sede_actual_nombre}
                        </p>
                        <p className="text-[11px] text-slate-500">{envio.sede_actual_ciudad}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <ModalidadBadge modalidad={envio.modalidad_entrega} />
                        <p className="mt-1 text-xs text-slate-600">
                          {envio.modalidad_entrega === 'SUCURSAL' && envio.sede_destino_nombre
                            ? envio.sede_destino_nombre
                            : envio.ciudad_destino}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <EstadoBadge estado={envio.estado_actual} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(envio.fecha_actualizacion)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          to={`/cliente/envios/${encodeURIComponent(envio.numero_guia)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
