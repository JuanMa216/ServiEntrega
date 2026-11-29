import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  DollarSign,
  Eye,
  Loader2,
  Package,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/client';
import { enviosApi } from '../../api/endpoints';
import { ESTADOS_ENVIO, type EstadoEnvio } from '../../api/types';
import { EstadoBadge, ModalidadBadge } from '../../components/EstadoBadge';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { formatCurrency, formatDateTime, toNumber } from '../../utils/format';

export function AuditoriaPage() {
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoEnvio | ''>('');
  const [searchText, setSearchText] = useState('');

  const kpisQuery = useQuery({
    queryKey: ['auditoria-kpis'],
    queryFn: () => enviosApi.listAuditoria(),
  });

  const tableQuery = useQuery({
    queryKey: ['auditoria-envios', estadoFiltro, searchText],
    queryFn: () =>
      enviosApi.listAuditoria({
        estado: estadoFiltro || undefined,
        search: searchText.trim() || undefined,
      }),
  });

  const kpis = useMemo(() => {
    const rows = kpisQuery.data ?? [];
    const total = rows.length;
    const entregados = rows.filter((r) => r.estado_actual === 'Entregado').length;
    const enCurso = total - entregados;
    const ingresosFletes = rows.reduce((acc, r) => acc + toNumber(r.costo_total), 0);
    const valorAsegurado = rows.reduce((acc, r) => acc + toNumber(r.valor_declarado), 0);

    return { total, entregados, enCurso, ingresosFletes, valorAsegurado };
  }, [kpisQuery.data]);

  const rows = tableQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Auditoría Global de Envíos</h1>
        <p className="mt-1 text-sm text-slate-500">
          Supervisión nacional sobre <code className="text-xs font-semibold">v_auditoria_envios</code>{' '}
          con trazabilidad de sedes, funcionarios y recaudación de fletes.
        </p>
      </div>

      {/* KPIs reales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total guías
            </span>
            <Package className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{kpis.total}</p>
          <p className="mt-1 text-xs text-slate-500">Registradas en sistema</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              En operación
            </span>
            <Truck className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">{kpis.enCurso}</p>
          <p className="mt-1 text-xs text-slate-500">Admitido / Tránsito / Reparto</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Entregadas
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{kpis.entregados}</p>
          <p className="mt-1 text-xs text-slate-500">Ciclo cerrado (inmutables)</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ingresos por fletes
            </span>
            <DollarSign className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(kpis.ingresosFletes)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Valor declarado: {formatCurrency(kpis.valorAsegurado)}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar guía, sede o empleado responsable..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="estado-audit" className="text-xs font-semibold text-slate-600">
              Estado:
            </label>
            <select
              id="estado-audit"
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

      {tableQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(tableQuery.error, 'Error al consultar auditoría.')}
        />
      )}

      {tableQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No se encontraron registros para los filtros seleccionados
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Guía</th>
                  <th className="px-4 py-3.5">Sedes (Origen → Actual / Destino)</th>
                  <th className="px-4 py-3.5">Responsables</th>
                  <th className="px-4 py-3.5">Modalidad &amp; Montos</th>
                  <th className="px-4 py-3.5">Estado &amp; Observación</th>
                  <th className="px-4 py-3.5">Fechas</th>
                  <th className="px-4 py-3.5 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.numero_guia} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-blue-700">
                      <Link
                        to={`/admin/envios/${encodeURIComponent(row.numero_guia)}`}
                        className="hover:underline"
                      >
                        {row.numero_guia}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="text-slate-600">Origen: {row.sede_origen}</p>
                      <p className="font-semibold text-blue-700">Actual: {row.sede_actual}</p>
                      {row.sede_destino && (
                        <p className="text-slate-500">Destino: {row.sede_destino}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="text-slate-800">
                        <span className="text-slate-500">Admisión:</span>{' '}
                        {row.empleado_admision_nombre}
                      </p>
                      <p className="text-slate-700">
                        <span className="text-slate-500">Últ. act.:</span>{' '}
                        {row.empleado_actualizacion_nombre}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <ModalidadBadge modalidad={row.modalidad_entrega} />
                      <p className="mt-1 font-bold text-emerald-700">
                        {formatCurrency(row.costo_total)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Decl: {formatCurrency(row.valor_declarado)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <EstadoBadge estado={row.estado_actual} />
                      {row.observacion_estado && (
                        <p
                          className="mt-1 max-w-[210px] truncate text-[11px] text-slate-500"
                          title={row.observacion_estado}
                        >
                          {row.observacion_estado}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[11px] text-slate-500">
                      <p>Adm: {formatDateTime(row.fecha_admision)}</p>
                      <p>Act: {formatDateTime(row.fecha_actualizacion)}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <Link
                        to={`/admin/envios/${encodeURIComponent(row.numero_guia)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
