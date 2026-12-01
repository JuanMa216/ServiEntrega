import { Check, ClipboardCheck, Navigation, PackageCheck, Truck } from 'lucide-react';
import { ESTADOS_ENVIO, type EstadoEnvio } from '../api/types';

interface EstadoStepperProps {
  estadoActual: EstadoEnvio;
}

const STEP_META: Record<
  EstadoEnvio,
  { label: string; description: string; Icon: typeof ClipboardCheck }
> = {
  Admitido: {
    label: 'Admitido',
    description: 'Registrado en sede origen',
    Icon: ClipboardCheck,
  },
  'En tránsito': {
    label: 'En tránsito',
    description: 'Despachado entre sedes',
    Icon: Truck,
  },
  'En reparto': {
    label: 'En reparto',
    description: 'En vehículo o listo en sucursal',
    Icon: Navigation,
  },
  Entregado: {
    label: 'Entregado',
    description: 'Ciclo logístico finalizado',
    Icon: PackageCheck,
  },
};

export function EstadoStepper({ estadoActual }: EstadoStepperProps) {
  const activeIdx = ESTADOS_ENVIO.indexOf(estadoActual);

  return (
    <div className="w-full">
      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        {ESTADOS_ENVIO.map((step, index) => {
          const isCompleted =
            index < activeIdx || (estadoActual === 'Entregado' && index === activeIdx);
          const isCurrent = index === activeIdx && estadoActual !== 'Entregado';
          const meta = STEP_META[step];
          const { Icon } = meta;

          const circleClass = isCompleted
            ? 'border-[#10b981] bg-[#10b981] text-[#0d0e15]'
            : isCurrent
              ? 'border-[#059669] bg-[#e8f8f1] text-[#065f46] ring-4 ring-[#10b981]/20'
              : 'border-[#d6d3cb] bg-[#faf8f2] text-[#a1a1aa]';

          const barClass = index < activeIdx ? 'bg-[#10b981]' : 'bg-[#e8e5df]';

          return (
            <li key={step} className="relative flex flex-col">
              <div className="flex items-center">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${circleClass}`}
                >
                  {isCompleted ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </div>
                {index < ESTADOS_ENVIO.length - 1 && (
                  <div className={`ml-3 hidden h-1 flex-1 rounded-full sm:block ${barClass}`} />
                )}
              </div>

              <div className="mt-2.5">
                <p
                  className={`text-sm font-semibold ${
                    isCompleted
                      ? 'text-[#059669]'
                      : isCurrent
                        ? 'text-[#065f46]'
                        : 'text-[#71717a]'
                  }`}
                >
                  {meta.label}
                </p>
                <p className="text-xs text-[#71717a]">{meta.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
