import type { AppRole, EstadoEnvio, NumericValue } from '../api/types';

export function toNumber(value: NumericValue | null | undefined, fallback = 0): number {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function formatCurrency(value: NumericValue | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  return copFormatter.format(toNumber(value));
}

export function formatDecimal(value: NumericValue | null | undefined, suffix = ''): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  return `${numberFormatter.format(toNumber(value))}${suffix}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return dateTimeFormatter.format(date);
}

export function formatPercent(value: NumericValue | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  const pct = toNumber(value) * 100;
  return `${pct.toFixed(2)}%`;
}

export function getNextEstado(current: EstadoEnvio): EstadoEnvio | null {
  switch (current) {
    case 'Admitido':
      return 'En tránsito';
    case 'En tránsito':
      return 'En reparto';
    case 'En reparto':
      return 'Entregado';
    case 'Entregado':
      return null;
  }
}

export function getDefaultRouteForRole(rol: AppRole): string {
  switch (rol) {
    case 'CLIENTE':
      return '/cliente/mis-envios';
    case 'EMPLEADO':
      return '/operacion/bandeja';
    case 'ADMINISTRADOR':
      return '/admin/auditoria';
  }
}

export function getRoleLabel(rol: AppRole): string {
  switch (rol) {
    case 'CLIENTE':
      return 'Cliente';
    case 'EMPLEADO':
      return 'Operación / Sede';
    case 'ADMINISTRADOR':
      return 'Administrador';
  }
}
