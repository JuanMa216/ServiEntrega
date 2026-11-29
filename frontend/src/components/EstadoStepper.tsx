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
          const isCompleted = index < activeIdx || (estadoActual === 'Entregado' && index === activeIdx);
          const isCurrent = index === activeIdx && estadoActual !== 'Entregado';
          const meta = STEP_META[step];
          const { Icon } = meta;

          const circleClass = isCompleted
            ? 'border-emerald-600 bg-emerald-600 text-white'
            : isCurrent
              ? 'border-blue-600 bg-blue-50 text-blue-700 ring-4 ring-blue-100'
              : 'border-slate-300 bg-white text-slate-400';

          const barClass = index < activeIdx ? 'bg-emerald-500' : 'bg-slate-200';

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
                      ? 'text-emerald-700'
                      : isCurrent
                        ? 'text-blue-700'
                        : 'text-slate-500'
                  }`}
                >
                  {meta.label}
                </p>
                <p className="text-xs text-slate-500">{meta.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
