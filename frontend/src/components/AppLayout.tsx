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

export function AppLayout() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.rol));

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
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">
              ServiEntrega
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Trazabilidad &amp; Logística
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Cerrar menú"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-slate-800 px-5 py-4">
        <div className="rounded-xl bg-slate-800/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-md bg-blue-500/20 px-2 py-0.5 text-[11px] font-semibold text-blue-300 ring-1 ring-inset ring-blue-500/30">
              {getRoleLabel(user.rol)}
            </span>
            <span className="font-mono text-[11px] text-slate-400">{user.dni_nit}</span>
          </div>
          <p className="mt-2 truncate text-sm font-semibold text-white">
            {user.nombres} {user.apellidos}
          </p>
          <p className="truncate text-xs text-slate-400">{user.correo}</p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-amber-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{sedeLabel}</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNav.map(({ label, to, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-rose-600/20 hover:border-rose-500/40 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar escritorio */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Drawer móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 sm:text-sm">
              <span className="font-semibold text-slate-700">ServiEntrega</span>
              <span>•</span>
              <span className="truncate">{sedeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-800">
                {user.nombres} {user.apellidos}
              </p>
              <p className="text-[11px] text-slate-500">{getRoleLabel(user.rol)}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:hidden"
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
