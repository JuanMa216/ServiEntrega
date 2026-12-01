import {
  Building2,
  ClipboardList,
  DollarSign,
  LogOut,
  MapPin,
  Menu,
  Package,
  PlusCircle,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { AppRole } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { getRoleLabel } from '../utils/format';

interface NavItem {
  label: string;
  to: string;
  Icon: typeof Package;
  roles: AppRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Mis Envíos',
    to: '/cliente/mis-envios',
    Icon: Package,
    roles: ['CLIENTE'],
  },
  {
    label: 'Auditoría Global',
    to: '/admin/auditoria',
    Icon: ShieldCheck,
    roles: ['ADMINISTRADOR'],
  },
  {
    label: 'Bandeja Operativa',
    to: '/operacion/bandeja',
    Icon: ClipboardList,
    roles: ['EMPLEADO', 'ADMINISTRADOR'],
  },
  {
    label: 'Nuevo Envío',
    to: '/operacion/nuevo-envio',
    Icon: PlusCircle,
    roles: ['EMPLEADO', 'ADMINISTRADOR'],
  },
  {
    label: 'Clientes',
    to: '/operacion/clientes',
    Icon: Users,
    roles: ['EMPLEADO', 'ADMINISTRADOR'],
  },
  {
    label: 'Sedes',
    to: '/admin/sedes',
    Icon: Building2,
    roles: ['ADMINISTRADOR'],
  },
  {
    label: 'Empleados',
    to: '/admin/empleados',
    Icon: UserCheck,
    roles: ['ADMINISTRADOR'],
  },
  {
    label: 'Tarifas',
    to: '/admin/tarifas',
    Icon: DollarSign,
    roles: ['ADMINISTRADOR'],
  },
];

function getInitials(nombres: string, apellidos: string): string {
  const first = nombres.trim().charAt(0).toUpperCase();
  const second = apellidos.trim().charAt(0).toUpperCase();
  return `${first}${second}` || 'SE';
}

function getShortRoleBadge(rol: AppRole): string {
  if (rol === 'CLIENTE') return 'CLIENTES';
  if (rol === 'EMPLEADO') return 'OPERACIÓN';
  return 'ADMIN';
}

export function AppLayout() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.rol));
  const initials = getInitials(user.nombres, user.apellidos);

  const sedeLabel =
    user.rol === 'CLIENTE'
      ? 'Portal Cliente Autenticado'
      : profile?.sede_nombre
        ? `${profile.sede_nombre} (${profile.sede_ciudad ?? ''})`
        : user.id_sede
          ? `Sede #${user.id_sede}`
          : 'Administración Nacional';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[#27272a] bg-[#121214] text-[#f4f4f5]">
      {/* Marca */}
      <div className="flex h-16 items-center justify-between border-b border-[#27272a] px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-gradient-to-br from-[#10b981] to-[#059669] text-[#0d0e15] shadow-sm ring-1 ring-[#34d399]/40">
            <Package className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-sm font-semibold leading-none tracking-tight text-white">
              ServiEntrega
            </span>
            <span className="mt-1 block text-[10px] font-medium leading-none text-[#a1a1aa]">
              Trazabilidad &amp; Logística
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded border border-[#10b981]/30 bg-[#18181b] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#34d399]">
            {getShortRoleBadge(user.rol)}
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-[#a1a1aa] hover:bg-[#18181b] hover:text-white lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tarjeta de usuario */}
      <div className="border-b border-[#27272a] p-3">
        <div className="rounded-lg border border-[#27272a] bg-[#18181b] p-3">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#3f3f46]/60 bg-[#27272a]">
              <span className="font-mono text-xs font-semibold tracking-wider text-[#34d399]">
                {initials}
              </span>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#18181b] bg-[#10b981]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#f4f4f5]">
                {user.nombres} {user.apellidos}
              </p>
              <p className="truncate font-mono text-[11px] text-[#a1a1aa]">Doc. {user.dni_nit}</p>
              <p className="truncate text-[10px] text-[#71717a]">{user.correo}</p>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#27272a] pt-2">
            <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-medium text-[#34d399]">
              <MapPin className="h-3 w-3 shrink-0 text-[#10b981]" />
              <span className="truncate">{sedeLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación */}
      <div className="px-5 pt-3 pb-1">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[1px] text-[#71717a]">
          Operaciones
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {visibleNav.map(({ label, to, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-l-2 border-[#10b981] bg-[#27272a] font-semibold text-[#f4f4f5] shadow-sm'
                  : 'text-[#a1a1aa] hover:bg-[#18181b] hover:text-[#f4f4f5]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-[#10b981]" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Cerrar sesión */}
      <div className="border-t border-[#27272a] p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-[#27272a] bg-[#18181b] px-3 py-2 font-mono text-xs font-medium text-[#d4d4d8] transition-colors hover:border-rose-500/40 hover:bg-rose-950/40 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8f6f0]">
      {/* Sidebar escritorio */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Drawer móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0d0e15]/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e8e5df] bg-[#fffdf9]/95 px-4 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-[#e8e5df] p-2 text-[#52525b] hover:bg-[#efece3] lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-[#71717a] sm:text-sm">
              <span className="font-semibold text-[#0d0e15]">ServiEntrega</span>
              <span>/</span>
              <span className="truncate font-medium text-[#52525b]">{sedeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-[#0d0e15]">
                {user.nombres} {user.apellidos}
              </p>
              <p className="font-mono text-[11px] text-[#71717a]">{getRoleLabel(user.rol)}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#e8e5df] px-3 py-1.5 text-xs font-medium text-[#27272a] hover:bg-[#efece3] lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
