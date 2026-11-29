import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Loader2, UserCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../api/client';
import { empleadosApi, sedesApi } from '../../api/endpoints';
import {
  ESTADOS_LABORALES,
  ROLES_EMPLEADO,
  type CreateEmpleadoDto,
  type Empleado,
  type EstadoLaboral,
  type RolEmpleado,
  type UpdateEmpleadoDto,
} from '../../api/types';
import { EstadoLaboralBadge } from '../../components/EstadoBadge';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { formatDateTime } from '../../utils/format';

interface EmpleadoFormState {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
  cargo_operativo: string;
  id_sede: string;
  estado_laboral: EstadoLaboral;
  rol: RolEmpleado;
  password: string;
  activo: boolean;
}

const EMPTY_FORM: EmpleadoFormState = {
  dni_nit: '',
  nombres: '',
  apellidos: '',
  telefono: '',
  correo: '',
  direccion_residencia: '',
  cargo_operativo: '',
  id_sede: '',
  estado_laboral: 'ACTIVO',
  rol: 'EMPLEADO',
  password: '',
  activo: true,
};

export function EmpleadosPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT' | null>(null);
  const [editingDni, setEditingDni] = useState<string | null>(null);
  const [form, setForm] = useState<EmpleadoFormState>(EMPTY_FORM);
  const [modalError, setModalError] = useState<string | null>(null);

  const empleadosQuery = useQuery({
    queryKey: ['empleados'],
    queryFn: () => empleadosApi.list(),
  });

  const sedesQuery = useQuery({
    queryKey: ['sedes-all'],
    queryFn: () => sedesApi.listAll(),
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateEmpleadoDto) => empleadosApi.create(dto),
    onSuccess: (created) => {
      setFeedback({
        type: 'success',
        message: `Empleado ${created.nombres} ${created.apellidos} (${created.dni_nit}) creado.`,
      });
      setModalMode(null);
      queryClient.invalidateQueries({ queryKey: ['empleados'] });
    },
    onError: (err) => setModalError(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ dni, dto }: { dni: string; dto: UpdateEmpleadoDto }) =>
      empleadosApi.update(dni, dto),
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        message: `Empleado ${updated.nombres} ${updated.apellidos} actualizado.`,
      });
      setModalMode(null);
      setEditingDni(null);
      queryClient.invalidateQueries({ queryKey: ['empleados'] });
    },
    onError: (err) => setModalError(extractErrorMessage(err)),
  });

  const sedes = sedesQuery.data ?? [];
  const empleados = empleadosQuery.data ?? [];

  useEffect(() => {
    if (modalMode === 'CREATE' && !form.id_sede && sedes.length > 0) {
      setForm((prev) => ({ ...prev, id_sede: String(sedes[0].id_sede) }));
    }
  }, [modalMode, form.id_sede, sedes]);

  const openCreate = () => {
    setModalError(null);
    setEditingDni(null);
    setForm({
      ...EMPTY_FORM,
      id_sede: sedes[0] ? String(sedes[0].id_sede) : '',
    });
    setModalMode('CREATE');
  };

  const openEdit = (emp: Empleado) => {
    setModalError(null);
    setEditingDni(emp.dni_nit);
    setForm({
      dni_nit: emp.dni_nit,
      nombres: emp.nombres,
      apellidos: emp.apellidos,
      telefono: emp.telefono,
      correo: emp.correo,
      direccion_residencia: emp.direccion_residencia,
      cargo_operativo: emp.cargo_operativo,
      id_sede: String(emp.id_sede),
      estado_laboral: emp.estado_laboral,
      rol: emp.rol ?? 'EMPLEADO',
      password: '',
      activo: emp.activo ?? true,
    });
    setModalMode('EDIT');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!form.id_sede || Number(form.id_sede) <= 0) {
      setModalError('Debes seleccionar una sede válida.');
      return;
    }

    if (modalMode === 'CREATE') {
      createMutation.mutate({
        dni_nit: form.dni_nit.trim(),
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        telefono: form.telefono.trim(),
        correo: form.correo.trim(),
        direccion_residencia: form.direccion_residencia.trim(),
        cargo_operativo: form.cargo_operativo.trim(),
        id_sede: Number(form.id_sede),
        estado_laboral: form.estado_laboral,
        rol: form.rol,
        password: form.password,
        activo: form.activo,
      });
      return;
    }

    if (modalMode === 'EDIT' && editingDni) {
      const dto: UpdateEmpleadoDto = {
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        telefono: form.telefono.trim(),
        correo: form.correo.trim(),
        direccion_residencia: form.direccion_residencia.trim(),
        cargo_operativo: form.cargo_operativo.trim(),
        id_sede: Number(form.id_sede),
        estado_laboral: form.estado_laboral,
        rol: form.rol,
        activo: form.activo,
      };
      if (form.password.trim().length > 0) {
        dto.password = form.password;
      }
      updateMutation.mutate({ dni: editingDni, dto });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestión de Empleados</h1>
          <p className="mt-1 text-sm text-slate-500">
            Administra personal operativo, asignación de sede, estado laboral y cuentas de acceso.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" />
          Nuevo empleado
        </button>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {empleadosQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(empleadosQuery.error, 'Error al cargar empleados.')}
        />
      )}

      {empleadosQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : empleados.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <UserCheck className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No hay empleados registrados</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Empleado</th>
                  <th className="px-4 py-3.5">Cargo &amp; Sede</th>
                  <th className="px-4 py-3.5">Estado laboral</th>
                  <th className="px-4 py-3.5">Cuenta / Rol</th>
                  <th className="px-4 py-3.5">Último acceso</th>
                  <th className="px-4 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {empleados.map((emp) => (
                  <tr key={emp.dni_nit} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {emp.nombres} {emp.apellidos}
                      </p>
                      <p className="font-mono text-xs text-slate-500">{emp.dni_nit}</p>
                      <p className="text-xs text-slate-500">{emp.correo}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-slate-800">{emp.cargo_operativo}</p>
                      <p className="text-slate-600">
                        {emp.sede_nombre} ({emp.sede_ciudad})
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <EstadoLaboralBadge estado={emp.estado_laboral} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                      {emp.rol ? (
                        <div className="space-y-1">
                          <span className="inline-flex rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                            {emp.rol}
                          </span>
                          <p
                            className={
                              emp.activo ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'
                            }
                          >
                            {emp.activo ? 'Acceso habilitado' : 'Acceso bloqueado'}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Sin cuenta</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(emp.ultimo_acceso)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(emp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'CREATE'
                  ? 'Registrar nuevo empleado'
                  : `Editar empleado ${editingDni}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">DNI / NIT</label>
                  <input
                    type="text"
                    required
                    disabled={modalMode === 'EDIT'}
                    maxLength={20}
                    value={form.dni_nit}
                    onChange={(e) => setForm({ ...form, dni_nit: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Teléfono</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Nombres</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={form.nombres}
                    onChange={(e) => setForm({ ...form, nombres: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Apellidos</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={form.apellidos}
                    onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Correo</label>
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={form.correo}
                    onChange={(e) => setForm({ ...form, correo: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Cargo operativo
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={form.cargo_operativo}
                    onChange={(e) => setForm({ ...form, cargo_operativo: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Dirección de residencia
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={form.direccion_residencia}
                  onChange={(e) => setForm({ ...form, direccion_residencia: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Sede</label>
                  <select
                    required
                    value={form.id_sede}
                    onChange={(e) => setForm({ ...form, id_sede: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                  >
                    <option value="">Selecciona una sede...</option>
                    {sedes.map((s) => (
                      <option key={s.id_sede} value={s.id_sede}>
                        {s.nombre_comercial} {!s.activa ? '(Inactiva)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Estado laboral
                  </label>
                  <select
                    value={form.estado_laboral}
                    onChange={(e) =>
                      setForm({ ...form, estado_laboral: e.target.value as EstadoLaboral })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                  >
                    {ESTADOS_LABORALES.map((est) => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Rol acceso</label>
                  <select
                    value={form.rol}
                    onChange={(e) => setForm({ ...form, rol: e.target.value as RolEmpleado })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                  >
                    {ROLES_EMPLEADO.map((rol) => (
                      <option key={rol} value={rol}>
                        {rol}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {modalMode === 'CREATE'
                    ? 'Contraseña inicial (mín. 6 caracteres)'
                    : 'Nueva contraseña (opcional, dejar vacío para mantener)'}
                </label>
                <input
                  type="password"
                  required={modalMode === 'CREATE'}
                  minLength={6}
                  maxLength={100}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Cuenta de acceso activa
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {modalMode === 'CREATE' ? 'Crear empleado' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
