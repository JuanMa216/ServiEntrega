import { CheckCircle2, Clock, PackageCheck, Truck } from 'lucide-react';
import type { EstadoEnvio, EstadoLaboral, ModalidadEntrega } from '../api/types';

const ESTADO_ENVIO_STYLES: Record<
  EstadoEnvio,
  { bg: string; text: string; ring: string; dot: string; Icon: typeof Clock }
> = {
  Admitido: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    ring: 'ring-amber-200',
    dot: 'bg-amber-500',
    Icon: Clock,
  },
  'En tránsito': {
    bg: 'bg-[#18181b]',
    text: 'text-[#34d399]',
    ring: 'ring-[#27272a]',
    dot: 'bg-[#10b981]',
    Icon: Truck,
  },
  'En reparto': {
    bg: 'bg-[#ccfbf1]',
    text: 'text-[#0f766e]',
    ring: 'ring-[#99f6e4]',
    dot: 'bg-[#14b8a6]',
    Icon: PackageCheck,
  },
  Entregado: {
    bg: 'bg-[#dcfce7]',
    text: 'text-[#065f46]',
    ring: 'ring-[#a7f3d0]',
    dot: 'bg-[#10b981]',
    Icon: CheckCircle2,
  },
};

export function EstadoBadge({ estado }: { estado: EstadoEnvio }) {
  const style = ESTADO_ENVIO_STYLES[estado] ?? ESTADO_ENVIO_STYLES.Admitido;
  const { Icon } = style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.bg} ${style.text} ${style.ring}`}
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
      className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${
        isSucursal
          ? 'bg-[#e8f8f1] text-[#065f46] ring-[#a7f3d0]'
          : 'bg-[#efece3] text-[#27272a] ring-[#d6d3cb]'
      }`}
    >
      {isSucursal ? 'Sucursal' : 'Domicilio'}
    </span>
  );
}

const LABORAL_STYLES: Record<EstadoLaboral, string> = {
  ACTIVO: 'bg-[#dcfce7] text-[#065f46] ring-[#a7f3d0]',
  VACACIONES: 'bg-amber-50 text-amber-800 ring-amber-200',
  INACTIVO: 'bg-[#efece3] text-[#52525b] ring-[#d6d3cb]',
  SUSPENDIDO: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export function EstadoLaboralBadge({ estado }: { estado: EstadoLaboral }) {
  const cls = LABORAL_STYLES[estado] ?? LABORAL_STYLES.INACTIVO;
  return (
    <span
      className={`inline-flex items-center rounded px-2.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset ${cls}`}
    >
      {estado}
    </span>
  );
}
