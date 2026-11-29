import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, DollarSign, Loader2, PlusCircle, Sparkles, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../api/client';
import { tarifasApi } from '../../api/endpoints';
import type { CreateTarifaDto } from '../../api/types';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import {
  formatCurrency,
  formatDateTime,
  formatDecimal,
  formatPercent,
} from '../../utils/format';

export function TarifasPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [showModal, setShowModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [nombreTarifa, setNombreTarifa] = useState('');
  const [tarifaBase, setTarifaBase] = useState('9000');
  const [valorPorKg, setValorPorKg] = useState('3000');
  const [divisorVolumetrico, setDivisorVolumetrico] = useState('5000');
  const [porcentajeSeguro, setPorcentajeSeguro] = useState('0.015');
  const [activarInmediato, setActivarInmediato] = useState(true);

  const tarifasQuery = useQuery({
    queryKey: ['tarifas'],
    queryFn: () => tarifasApi.list(),
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateTarifaDto) => tarifasApi.create(dto),
    onSuccess: (created) => {
      setFeedback({
        type: 'success',
        message: `Tarifa "${created.nombre_tarifa}" creada${
          created.vigente ? ' y activada como vigente' : ''
        }.`,
      });
      setShowModal(false);
      setNombreTarifa('');
      setModalError(null);
      queryClient.invalidateQueries({ queryKey: ['tarifas'] });
    },
    onError: (err) => setModalError(extractErrorMessage(err)),
  });

  const activarMutation = useMutation({
    mutationFn: (id: number) => tarifasApi.activar(id),
    onSuccess: (activated) => {
      setFeedback({
        type: 'success',
        message: `Tarifa "${activated.nombre_tarifa}" activada como única vigente.`,
      });
      queryClient.invalidateQueries({ queryKey: ['tarifas'] });
    },
    onError: (err) => setFeedback({ type: 'error', message: extractErrorMessage(err) }),
  });

  const tarifas = tarifasQuery.data ?? [];
  const tarifaVigente = tarifas.find((t) => t.vigente);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);
    createMutation.mutate({
      nombre_tarifa: nombreTarifa.trim(),
      tarifa_base: Number(tarifaBase),
      valor_por_kg: Number(valorPorKg),
      divisor_volumetrico: Number(divisorVolumetrico),
      porcentaje_seguro: Number(porcentajeSeguro),
      activar: activarInmediato,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Parámetros de Tarifas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Controla la fórmula determinística de liquidación de fletes (solo una tarifa vigente a
            la vez).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalError(null);
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          Nueva tarifa
        </button>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {tarifasQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(tarifasQuery.error, 'Error al cargar tarifas.')}
        />
      )}

      {tarifasQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : (
        <>
          {/* Tarifa vigente destacada */}
          {tarifaVigente && (
            <div className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Tarifa vigente actual
                    </span>
                    <h2 className="mt-1 text-xl font-bold text-slate-900">
                      {tarifaVigente.nombre_tarifa}
                    </h2>
                  </div>
                </div>
                <span className="text-xs text-slate-500">
                  Actualizada: {formatDateTime(tarifaVigente.fecha_actualizacion)}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-white p-4 ring-1 ring-emerald-200">
                  <span className="text-xs text-slate-500">Tarifa base</span>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatCurrency(tarifaVigente.tarifa_base)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-4 ring-1 ring-emerald-200">
                  <span className="text-xs text-slate-500">Valor por kg facturable</span>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatCurrency(tarifaVigente.valor_por_kg)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-4 ring-1 ring-emerald-200">
                  <span className="text-xs text-slate-500">Divisor volumétrico</span>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatDecimal(tarifaVigente.divisor_volumetrico)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-4 ring-1 ring-emerald-200">
                  <span className="text-xs text-slate-500">Seguro s/ valor declarado</span>
                  <p className="mt-1 text-lg font-bold text-emerald-700">
                    {formatPercent(tarifaVigente.porcentaje_seguro)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Historial completo */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <DollarSign className="h-4 w-4 text-blue-600" />
                Historial de parámetros tarifarios
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">ID / Nombre</th>
                    <th className="px-4 py-3.5">Tarifa base</th>
                    <th className="px-4 py-3.5">Valor / kg</th>
                    <th className="px-4 py-3.5">Divisor vol.</th>
                    <th className="px-4 py-3.5">Seguro</th>
                    <th className="px-4 py-3.5">Estado</th>
                    <th className="px-4 py-3.5">Actualización</th>
                    <th className="px-4 py-3.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tarifas.map((t) => (
                    <tr key={t.id_tarifa} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{t.nombre_tarifa}</p>
                        <p className="font-mono text-xs text-slate-400">#{t.id_tarifa}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-800">
                        {formatCurrency(t.tarifa_base)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-800">
                        {formatCurrency(t.valor_por_kg)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {formatDecimal(t.divisor_volumetrico)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {formatPercent(t.porcentaje_seguro)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {t.vigente ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                            Vigente
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            Histórica
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(t.fecha_actualizacion)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {!t.vigente && (
                          <button
                            type="button"
                            onClick={() => activarMutation.mutate(t.id_tarifa)}
                            disabled={activarMutation.isPending}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
                          >
                            Activar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Crear parámetro de tarifa</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="mt-3">
                <FeedbackBanner
                  type="error"
                  message={modalError}
                  onDismiss={() => setModalError(null)}
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nombre de la tarifa
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Tarifa Nacional 2026 Q4"
                  value={nombreTarifa}
                  onChange={(e) => setNombreTarifa(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Tarifa base (COP)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={tarifaBase}
                    onChange={(e) => setTarifaBase(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Valor por kg (COP)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={valorPorKg}
                    onChange={(e) => setValorPorKg(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Divisor volumétrico
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={divisorVolumetrico}
                    onChange={(e) => setDivisorVolumetrico(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Factor seguro (0 a 1)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    max="1"
                    required
                    value={porcentajeSeguro}
                    onChange={(e) => setPorcentajeSeguro(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={activarInmediato}
                  onChange={(e) => setActivarInmediato(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Activar inmediatamente como tarifa vigente
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Guardar tarifa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
