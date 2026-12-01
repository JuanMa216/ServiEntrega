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
    <div className="space-y-5">
      <div>
        <span className="inline-block rounded-sm bg-[#27272a] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4edea3]">
          CONTROL GLOBAL • AUDITORÍA
        </span>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0d0e15] sm:text-3xl">
          Auditoría Global de Envíos
        </h1>
        <p className="mt-1 text-sm text-[#52525b]">
          Supervisión nacional con trazabilidad de sedes, funcionarios responsables y recaudación de
          fletes.
        </p>
      </div>

      {/* KPIs reales */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              Total guías
            </span>
            <Package className="h-4 w-4 text-[#059669]" />
          </div>
          <p className="mt-1.5 font-mono text-3xl font-bold text-[#0d0e15]">{kpis.total}</p>
          <p className="mt-1 text-xs text-[#71717a]">Registradas en sistema</p>
        </div>

        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              En operación
            </span>
            <Truck className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 font-mono text-3xl font-bold text-amber-700">{kpis.enCurso}</p>
          <p className="mt-1 text-xs text-[#71717a]">Admitido / Tránsito / Reparto</p>
        </div>

        <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#52525b]">
              Entregadas
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
          </div>
          <p className="mt-1.5 font-mono text-3xl font-bold text-[#059669]">{kpis.entregados}</p>
          <p className="mt-1 text-xs text-[#71717a]">Ciclo cerrado (inmutables)</p>
        </div>

        <div className="rounded-sm border border-[#27272a] bg-[#121215] p-4 text-[#f4f4f5] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
              Ingresos por fletes
            </span>
            <DollarSign className="h-4 w-4 text-[#4edea3]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#4edea3]">
            {formatCurrency(kpis.ingresosFletes)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#a1a1aa]">
            Decl: {formatCurrency(kpis.valorAsegurado)}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-sm border border-[#e8e5df] bg-[#fffdf9] p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar guía, sede o empleado responsable..."
              className="w-full rounded-sm border border-[#d6d3cb] bg-[#faf8f2] py-2 pl-9 pr-3 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="estado-audit"
              className="font-mono text-[11px] font-semibold uppercase text-[#52525b]"
            >
              Estado:
            </label>
            <select
              id="estado-audit"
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

      {tableQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(tableQuery.error, 'Error al consultar auditoría.')}
        />
      )}

      {tableQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-sm border border-[#e8e5df] bg-[#fffdf9] py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#10b981]" />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-sm border border-dashed border-[#d6d3cb] bg-[#fffdf9] py-14 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#a1a1aa]" />
          <p className="mt-3 text-sm font-semibold text-[#27272a]">
            No se encontraron registros para los filtros seleccionados
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-sm border border-[#e8e5df] bg-[#fffdf9] shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#e8e5df] text-left text-sm">
              <thead className="bg-[#faf8f2] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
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
              <tbody className="divide-y divide-[#f0ede6]">
                {rows.map((row) => (
                  <tr key={row.numero_guia} className="hover:bg-[#faf8f2]">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <Link
                        to={`/admin/envios/${encodeURIComponent(row.numero_guia)}`}
                        className="font-mono text-xs font-bold text-[#059669] hover:underline"
                      >
                        {row.numero_guia}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="text-[#52525b]">Origen: {row.sede_origen}</p>
                      <p className="font-semibold text-[#059669]">Actual: {row.sede_actual}</p>
                      {row.sede_destino && (
                        <p className="text-[#71717a]">Destino: {row.sede_destino}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="text-[#0d0e15]">
                        <span className="text-[#71717a]">Admisión:</span>{' '}
                        {row.empleado_admision_nombre}
                      </p>
                      <p className="text-[#52525b]">
                        <span className="text-[#71717a]">Últ. act.:</span>{' '}
                        {row.empleado_actualizacion_nombre}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <ModalidadBadge modalidad={row.modalidad_entrega} />
                      <p className="mt-1 font-mono font-bold text-[#059669]">
                        {formatCurrency(row.costo_total)}
                      </p>
                      <p className="font-mono text-[11px] text-[#71717a]">
                        Decl: {formatCurrency(row.valor_declarado)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <EstadoBadge estado={row.estado_actual} />
                      {row.observacion_estado && (
                        <p
                          className="mt-1 max-w-[210px] truncate text-[11px] text-[#71717a]"
                          title={row.observacion_estado}
                        >
                          {row.observacion_estado}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-[#71717a]">
                      <p>Adm: {formatDateTime(row.fecha_admision)}</p>
                      <p>Act: {formatDateTime(row.fecha_actualizacion)}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <Link
                        to={`/admin/envios/${encodeURIComponent(row.numero_guia)}`}
                        className="inline-flex items-center gap-1 rounded-sm border border-[#d6d3cb] bg-[#fffdf9] px-2.5 py-1.5 text-xs font-semibold text-[#27272a] hover:border-[#10b981] hover:text-[#059669]"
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
