import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Loader2, Search, UserPlus, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../api/client';
import { clientesApi } from '../../api/endpoints';
import type { Cliente, CreateClienteDto, UpdateClienteDto } from '../../api/types';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { formatDateTime } from '../../utils/format';

export function ClientesPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT' | null>(null);
  const [editingDni, setEditingDni] = useState<string | null>(null);
  const [form, setForm] = useState<CreateClienteDto>({
    dni_nit: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    correo: '',
    direccion_residencia: '',
  });
  const [modalError, setModalError] = useState<string | null>(null);

  const clientesQuery = useQuery({
    queryKey: ['clientes', search],
    queryFn: () => clientesApi.list(search.trim() || undefined),
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateClienteDto) => clientesApi.create(dto),
    onSuccess: (created) => {
      setFeedback({
        type: 'success',
        message: `Cliente ${created.nombres} ${created.apellidos} (${created.dni_nit}) registrado.`,
      });
      setModalMode(null);
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      queryClient.invalidateQueries({ queryKey: ['clientes-select'] });
    },
    onError: (err) => setModalError(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ dni, dto }: { dni: string; dto: UpdateClienteDto }) =>
      clientesApi.update(dni, dto),
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        message: `Datos de ${updated.nombres} ${updated.apellidos} actualizados.`,
      });
      setModalMode(null);
      setEditingDni(null);
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      queryClient.invalidateQueries({ queryKey: ['clientes-select'] });
    },
    onError: (err) => setModalError(extractErrorMessage(err)),
  });

  const openCreate = () => {
    setModalError(null);
    setEditingDni(null);
    setForm({
      dni_nit: '',
      nombres: '',
      apellidos: '',
      telefono: '',
      correo: '',
      direccion_residencia: '',
    });
    setModalMode('CREATE');
  };

  const openEdit = (cliente: Cliente) => {
    setModalError(null);
    setEditingDni(cliente.dni_nit);
    setForm({
      dni_nit: cliente.dni_nit,
      nombres: cliente.nombres,
      apellidos: cliente.apellidos,
      telefono: cliente.telefono,
      correo: cliente.correo,
      direccion_residencia: cliente.direccion_residencia,
    });
    setModalMode('EDIT');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (modalMode === 'CREATE') {
      createMutation.mutate({
        dni_nit: form.dni_nit.trim(),
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        telefono: form.telefono.trim(),
        correo: form.correo.trim(),
        direccion_residencia: form.direccion_residencia.trim(),
      });
      return;
    }

    if (modalMode === 'EDIT' && editingDni) {
      updateMutation.mutate({
        dni: editingDni,
        dto: {
          nombres: form.nombres.trim(),
          apellidos: form.apellidos.trim(),
          telefono: form.telefono.trim(),
          correo: form.correo.trim(),
          direccion_residencia: form.direccion_residencia.trim(),
        },
      });
    }
  };

  const clientes = clientesQuery.data ?? [];
  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Directorio de Clientes</h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulta, registra y actualiza remitentes y destinatarios (catálogo Persona/Cliente).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" />
          Nuevo cliente
        </button>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por DNI/NIT, nombres, apellidos o correo..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {clientesQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(clientesQuery.error, 'Error al cargar clientes.')}
        />
      )}

      {clientesQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : clientes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            No se encontraron clientes
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">DNI / NIT</th>
                  <th className="px-4 py-3.5">Nombre completo</th>
                  <th className="px-4 py-3.5">Contacto</th>
                  <th className="px-4 py-3.5">Dirección residencia</th>
                  <th className="px-4 py-3.5">Registro</th>
                  <th className="px-4 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clientes.map((c) => (
                  <tr key={c.dni_nit} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {c.dni_nit}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {c.nombres} {c.apellidos}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="text-slate-800">{c.correo}</p>
                      <p className="text-slate-500">{c.telefono}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {c.direccion_residencia}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {formatDateTime(c.fecha_registro)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'CREATE' ? 'Registrar nuevo cliente' : `Editar cliente ${editingDni}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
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
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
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
                  {modalMode === 'CREATE' ? 'Registrar' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
