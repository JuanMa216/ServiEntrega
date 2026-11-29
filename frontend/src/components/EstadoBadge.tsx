import { CheckCircle2, Clock, PackageCheck, Truck } from 'lucide-react';
import type { EstadoEnvio, EstadoLaboral, ModalidadEntrega } from '../api/types';

const ESTADO_ENVIO_STYLES: Record<
  EstadoEnvio,
  { bg: string; text: string; ring: string; Icon: typeof Clock }
> = {
  Admitido: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    ring: 'ring-slate-200',
    Icon: Clock,
  },
  'En tránsito': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    ring: 'ring-blue-200',
    Icon: Truck,
  },
  'En reparto': {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-200',
    Icon: PackageCheck,
  },
  Entregado: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-200',
    Icon: CheckCircle2,
  },
};

export function EstadoBadge({ estado }: { estado: EstadoEnvio }) {
  const style = ESTADO_ENVIO_STYLES[estado] ?? ESTADO_ENVIO_STYLES.Admitido;
  const { Icon } = style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.bg} ${style.text} ${style.ring}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {estado}
    </span>
  );
}

export function ModalidadBadge({ modalidad }: { modalidad: ModalidadEntrega }) {
  const isSucursal = modalidad === 'SUCURSAL';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
        isSucursal
          ? 'bg-indigo-50 text-indigo-700 ring-indigo-200'
          : 'bg-sky-50 text-sky-700 ring-sky-200'
      }`}
    >
      {isSucursal ? 'Sucursal' : 'Domicilio'}
    </span>
  );
}

const LABORAL_STYLES: Record<EstadoLaboral, string> = {
  ACTIVO: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  VACACIONES: 'bg-amber-50 text-amber-700 ring-amber-200',
  INACTIVO: 'bg-slate-100 text-slate-600 ring-slate-200',
  SUSPENDIDO: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export function EstadoLaboralBadge({ estado }: { estado: EstadoLaboral }) {
  const cls = LABORAL_STYLES[estado] ?? LABORAL_STYLES.INACTIVO;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}
    >
      {estado}
    </span>
  );
}
