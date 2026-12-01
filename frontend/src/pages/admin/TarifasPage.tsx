import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calculator,
  CheckCircle2,
  DollarSign,
  Loader2,
  PlusCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../api/client';
import { tarifasApi } from '../../api/endpoints';
import type { CreateTarifaDto } from '../../api/types';
import { CotizadorCard } from '../../components/CotizadorCard';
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
  const [showSimulator, setShowSimulator] = useState(true);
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
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#10b981]">
            PARÁMETROS OPERATIVOS / LIQUIDACIÓN DE FLETES
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0d0e15] sm:text-3xl">
            Parámetros de Tarifas
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Controla y audita la fórmula determinística de liquidación de fletes nacionales (solo
            una tarifa vigente a la vez).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSimulator((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#efece3] px-3 py-2 text-xs font-semibold text-[#065f46] shadow-sm hover:bg-[#e8e5df]"
          >
            <Calculator className="h-4 w-4" />
            {showSimulator ? 'Ocultar simulador' : 'Simular cálculo'}
          </button>
          <button
            type="button"
            onClick={() => {
              setModalError(null);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-sm bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#0d0e15] shadow-sm hover:bg-[#34d399]"
          >
            <PlusCircle className="h-4 w-4" />
            Nueva tarifa
          </button>
        </div>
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
        <div className="flex items-center justify-center rounded-lg border border-[#e8e5df] bg-[#fffdf9] py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#10b981]" />
        </div>
      ) : (
        <>
          {/* Tarifa vigente destacada estilo Esmeralda & Carbón */}
          {tarifaVigente && (
            <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-[0_4px_20px_rgba(16,185,129,0.08)]">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-[#e8f8f1] text-[#059669]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f4ea] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#10b981]">
                        <span className="h-2 w-2 rounded-full bg-[#10b981]" />
                        TARIFA VIGENTE ACTUAL
                      </span>
                      <span className="font-mono text-xs text-[#71717a]">
                        #{tarifaVigente.id_tarifa}
                      </span>
                    </div>
                    <h2 className="mt-1 text-xl font-bold text-[#0d0e15] sm:text-2xl">
                      {tarifaVigente.nombre_tarifa}
                    </h2>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#52525b]">
                  Actualizada: {formatDateTime(tarifaVigente.fecha_actualizacion)}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded bg-[#faf8f2] p-3.5 ring-1 ring-[#e8e5df]">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#71717a]">
                    Tarifa base
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#0d0e15]">
                    {formatCurrency(tarifaVigente.tarifa_base)}
                  </p>
                </div>
                <div className="rounded bg-[#faf8f2] p-3.5 ring-1 ring-[#e8e5df]">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#71717a]">
                    Valor / kg facturable
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#0d0e15]">
                    {formatCurrency(tarifaVigente.valor_por_kg)}
                  </p>
                </div>
                <div className="rounded bg-[#faf8f2] p-3.5 ring-1 ring-[#e8e5df]">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#71717a]">
                    Divisor volumétrico
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#0d0e15]">
                    {formatDecimal(tarifaVigente.divisor_volumetrico)}
                  </p>
                </div>
                <div className="rounded bg-[#e8f8f1]/70 p-3.5 ring-1 ring-[#a7f3d0]">
                  <span className="font-mono text-[11px] font-semibold uppercase text-[#065f46]">
                    Seguro s/ valor decl.
                  </span>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#059669]">
                    {formatPercent(tarifaVigente.porcentaje_seguro)}
                  </p>
                </div>
              </div>

              {/* Barra oscura de fórmula determinística */}
              <div className="mt-3 flex flex-col justify-between gap-2 rounded bg-[#121215] px-4 py-3 text-xs text-[#e4e4e7] sm:flex-row sm:items-center">
                <div className="font-mono">
                  <span className="font-semibold text-[#4edea3]">Σ FÓRMULA: </span>
                  Flete = {formatCurrency(tarifaVigente.tarifa_base)} + (max(Peso Real, L×A×H /{' '}
                  {formatDecimal(tarifaVigente.divisor_volumetrico)}) ×{' '}
                  {formatCurrency(tarifaVigente.valor_por_kg)}) + (Valor Decl. ×{' '}
                  {formatPercent(tarifaVigente.porcentaje_seguro)})
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#18181b] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#34d399] ring-1 ring-[#27272a]">
                  <CheckCircle2 className="h-3 w-3" />
                  TARIFA ÚNICA ACTIVA
                </span>
              </div>
            </div>
          )}

          {showSimulator && <CotizadorCard title="Simulador de Cotización en Vivo" />}

          {/* Historial completo */}
          <div className="overflow-hidden rounded-lg border border-[#e8e5df] bg-[#fffdf9] shadow-sm">
            <div className="border-b border-[#e8e5df] px-5 py-3.5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#0d0e15]">
                <DollarSign className="h-4 w-4 text-[#059669]" />
                Historial de parámetros tarifarios
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#e8e5df] text-left text-sm">
                <thead className="bg-[#faf8f2] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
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
                <tbody className="divide-y divide-[#f0ede6]">
                  {tarifas.map((t) => (
                    <tr key={t.id_tarifa} className="hover:bg-[#faf8f2]">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0d0e15]">{t.nombre_tarifa}</p>
                        <p className="font-mono text-xs text-[#71717a]">#{t.id_tarifa}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-medium text-[#27272a]">
                        {formatCurrency(t.tarifa_base)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-medium text-[#27272a]">
                        {formatCurrency(t.valor_por_kg)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[#52525b]">
                        {formatDecimal(t.divisor_volumetrico)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-[#059669]">
                        {formatPercent(t.porcentaje_seguro)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {t.vigente ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f8f1] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#065f46] ring-1 ring-[#a7f3d0]">
                            Vigente
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-[#efece3] px-2.5 py-0.5 font-mono text-xs font-medium text-[#52525b]">
                            Histórica
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[#71717a]">
                        {formatDateTime(t.fecha_actualizacion)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {!t.vigente && (
                          <button
                            type="button"
                            onClick={() => activarMutation.mutate(t.id_tarifa)}
                            disabled={activarMutation.isPending}
                            className="rounded-sm bg-[#10b981] px-3 py-1.5 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399] disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0e15]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e8e5df] pb-3">
              <h3 className="text-base font-bold text-[#0d0e15]">Crear parámetro de tarifa</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded p-1 text-[#71717a] hover:bg-[#efece3]"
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
                <label className="block text-xs font-semibold text-[#27272a]">
                  Nombre de la tarifa
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Tarifa Nacional 2026 Q4"
                  value={nombreTarifa}
                  onChange={(e) => setNombreTarifa(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">
                    Tarifa base (COP)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={tarifaBase}
                    onChange={(e) => setTarifaBase(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">
                    Valor por kg (COP)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={valorPorKg}
                    onChange={(e) => setValorPorKg(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">
                    Divisor volumétrico
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={divisorVolumetrico}
                    onChange={(e) => setDivisorVolumetrico(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">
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
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#27272a]">
                <input
                  type="checkbox"
                  checked={activarInmediato}
                  onChange={(e) => setActivarInmediato(e.target.checked)}
                  className="h-4 w-4 rounded border-[#d6d3cb] text-[#10b981]"
                />
                Activar inmediatamente como tarifa vigente
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-md border border-[#d6d3cb] px-4 py-2 text-xs font-semibold text-[#52525b]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399] disabled:opacity-60"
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
