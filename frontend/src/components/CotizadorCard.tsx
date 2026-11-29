import { useMutation } from '@tanstack/react-query';
import { Calculator, Loader2, Scale } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../api/client';
import { enviosApi } from '../api/endpoints';
import type { CotizacionResponse, CotizarEnvioDto } from '../api/types';
import { formatCurrency, formatDecimal } from '../utils/format';

interface CotizadorCardProps {
  title?: string;
  subtitle?: string;
  initialValues?: Partial<CotizarEnvioDto>;
  onQuoted?: (quote: CotizacionResponse, inputs: CotizarEnvioDto) => void;
  compact?: boolean;
}

export function CotizadorCard({
  title = 'Calculadora de Cotización de Flete',
  subtitle = 'Calcula en PostgreSQL (fn_cotizar_flete) el mayor entre peso real y peso volumétrico más seguro.',
  initialValues,
  onQuoted,
  compact = false,
}: CotizadorCardProps) {
  const [pesoKg, setPesoKg] = useState(String(initialValues?.peso_kg ?? 2));
  const [largoCm, setLargoCm] = useState(String(initialValues?.largo_cm ?? 30));
  const [anchoCm, setAnchoCm] = useState(String(initialValues?.ancho_cm ?? 20));
  const [altoCm, setAltoCm] = useState(String(initialValues?.alto_cm ?? 15));
  const [valorDeclarado, setValorDeclarado] = useState(
    String(initialValues?.valor_declarado ?? 100000),
  );
  const [quote, setQuote] = useState<CotizacionResponse | null>(null);

  useEffect(() => {
    if (initialValues?.peso_kg !== undefined) setPesoKg(String(initialValues.peso_kg));
    if (initialValues?.largo_cm !== undefined) setLargoCm(String(initialValues.largo_cm));
    if (initialValues?.ancho_cm !== undefined) setAnchoCm(String(initialValues.ancho_cm));
    if (initialValues?.alto_cm !== undefined) setAltoCm(String(initialValues.alto_cm));
    if (initialValues?.valor_declarado !== undefined) {
      setValorDeclarado(String(initialValues.valor_declarado));
    }
  }, [
    initialValues?.peso_kg,
    initialValues?.largo_cm,
    initialValues?.ancho_cm,
    initialValues?.alto_cm,
    initialValues?.valor_declarado,
  ]);

  const mutation = useMutation({
    mutationFn: (dto: CotizarEnvioDto) => enviosApi.cotizar(dto),
    onSuccess: (data, variables) => {
      setQuote(data);
      onQuoted?.(data, variables);
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      peso_kg: Number(pesoKg),
      largo_cm: Number(largoCm),
      ancho_cm: Number(anchoCm),
      alto_cm: Number(altoCm),
      valor_declarado: Number(valorDeclarado),
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <Calculator className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div
          className={`grid gap-3 ${
            compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-5'
          }`}
        >
          <div>
            <label className="block text-xs font-medium text-slate-700">Peso (kg)</label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              required
              value={pesoKg}
              onChange={(e) => setPesoKg(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Largo (cm)</label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={largoCm}
              onChange={(e) => setLargoCm(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Ancho (cm)</label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={anchoCm}
              onChange={(e) => setAnchoCm(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Alto (cm)</label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={altoCm}
              onChange={(e) => setAltoCm(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div className={compact ? 'col-span-2 sm:col-span-2' : ''}>
            <label className="block text-xs font-medium text-slate-700">
              Valor declarado (COP)
            </label>
            <input
              type="number"
              step="100"
              min="0"
              required
              value={valorDeclarado}
              onChange={(e) => setValorDeclarado(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Scale className="h-4 w-4" />
            )}
            Cotizar envío
          </button>

          {mutation.isError && (
            <p className="text-xs font-medium text-rose-600">
              {extractErrorMessage(mutation.error)}
            </p>
          )}
        </div>
      </form>

      {quote && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Cotización oficial ({quote.nombre_tarifa})
            </span>
            <span className="text-lg font-bold text-emerald-700">
              {formatCurrency(quote.costo_total)}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-xs">
            <div>
              <dt className="text-slate-500">Peso real</dt>
              <dd className="font-semibold text-slate-800">
                {formatDecimal(quote.peso_real_kg, ' kg')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Peso volumétrico</dt>
              <dd className="font-semibold text-slate-800">
                {formatDecimal(quote.peso_volumetrico_kg, ' kg')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Peso facturable</dt>
              <dd className="font-semibold text-blue-700">
                {formatDecimal(quote.peso_facturable_kg, ' kg')}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
