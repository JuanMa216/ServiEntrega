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
  subtitle,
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
    <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#e8f8f1] text-[#059669] ring-1 ring-[#a7f3d0]">
          <Calculator className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-[#0d0e15]">{title}</h3>
          {subtitle && <p className="text-xs text-[#52525b]">{subtitle}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div
          className={`grid gap-3 ${
            compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-5'
          }`}
        >
          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#52525b]">
              Peso (kg)
            </label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              required
              value={pesoKg}
              onChange={(e) => setPesoKg(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm text-[#09090b] focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#52525b]">
              Largo (cm)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={largoCm}
              onChange={(e) => setLargoCm(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm text-[#09090b] focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#52525b]">
              Ancho (cm)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={anchoCm}
              onChange={(e) => setAnchoCm(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm text-[#09090b] focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#52525b]">
              Alto (cm)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={altoCm}
              onChange={(e) => setAltoCm(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm text-[#09090b] focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>
          <div className={compact ? 'col-span-2 sm:col-span-2' : ''}>
            <label className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#52525b]">
              Valor declarado (COP)
            </label>
            <input
              type="number"
              step="100"
              min="0"
              required
              value={valorDeclarado}
              onChange={(e) => setValorDeclarado(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm text-[#09090b] focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-md bg-[#10b981] px-4 py-2 text-sm font-semibold text-[#0d0e15] shadow-sm transition-colors hover:bg-[#34d399] disabled:opacity-60"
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
        <div className="mt-4 rounded-lg border border-[#27272a] bg-[#121215] p-4 text-[#f4f4f5]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] pb-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
              Cotización ({quote.nombre_tarifa})
            </span>
            <span className="font-mono text-xl font-bold text-[#4edea3]">
              {formatCurrency(quote.costo_total)}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-xs">
            <div>
              <dt className="text-[#a1a1aa]">Peso real</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#f4f4f5]">
                {formatDecimal(quote.peso_real_kg, ' kg')}
              </dd>
            </div>
            <div>
              <dt className="text-[#a1a1aa]">Peso volumétrico</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#f4f4f5]">
                {formatDecimal(quote.peso_volumetrico_kg, ' kg')}
              </dd>
            </div>
            <div>
              <dt className="text-[#a1a1aa]">Peso facturable</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#34d399]">
                {formatDecimal(quote.peso_facturable_kg, ' kg')}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
