import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Edit3, Loader2, PlusCircle, Power, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../api/client';
import { sedesApi } from '../../api/endpoints';
import type { CreateSedeDto, Sede, UpdateSedeDto } from '../../api/types';
import { FeedbackBanner } from '../../components/FeedbackBanner';

export function SedesPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT' | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CreateSedeDto>({
    nombre_comercial: '',
    direccion: '',
    ciudad: '',
    departamento: '',
    telefono_contacto: '',
    horario_atencion: '',
    activa: true,
  });
  const [modalError, setModalError] = useState<string | null>(null);

  const sedesQuery = useQuery({
    queryKey: ['sedes-all'],
    queryFn: () => sedesApi.listAll(),
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateSedeDto) => sedesApi.create(dto),
    onSuccess: (created) => {
      setFeedback({
        type: 'success',
        message: `Sede "${created.nombre_comercial}" creada correctamente.`,
      });
      setModalMode(null);
      queryClient.invalidateQueries({ queryKey: ['sedes-all'] });
      queryClient.invalidateQueries({ queryKey: ['sedes-activas'] });
    },
    onError: (err) => setModalError(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateSedeDto }) => sedesApi.update(id, dto),
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        message: `Sede "${updated.nombre_comercial}" actualizada (${
          updated.activa ? 'Activa' : 'Inactiva'
        }).`,
      });
      setModalMode(null);
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['sedes-all'] });
      queryClient.invalidateQueries({ queryKey: ['sedes-activas'] });
    },
    onError: (err) => {
      const msg = extractErrorMessage(err);
      if (modalMode) {
        setModalError(msg);
      } else {
        setFeedback({ type: 'error', message: msg });
      }
    },
  });

  const openCreate = () => {
    setModalError(null);
    setEditingId(null);
    setForm({
      nombre_comercial: '',
      direccion: '',
      ciudad: '',
      departamento: '',
      telefono_contacto: '',
      horario_atencion: '',
      activa: true,
    });
    setModalMode('CREATE');
  };

  const openEdit = (sede: Sede) => {
    setModalError(null);
    setEditingId(sede.id_sede);
    setForm({
      nombre_comercial: sede.nombre_comercial,
      direccion: sede.direccion,
      ciudad: sede.ciudad,
      departamento: sede.departamento,
      telefono_contacto: sede.telefono_contacto,
      horario_atencion: sede.horario_atencion,
      activa: sede.activa,
    });
    setModalMode('EDIT');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const payload = {
      nombre_comercial: form.nombre_comercial.trim(),
      direccion: form.direccion.trim(),
      ciudad: form.ciudad.trim(),
      departamento: form.departamento.trim(),
      telefono_contacto: form.telefono_contacto.trim(),
      horario_atencion: form.horario_atencion.trim(),
      activa: Boolean(form.activa),
    };

    if (modalMode === 'CREATE') {
      createMutation.mutate(payload);
    } else if (modalMode === 'EDIT' && editingId !== null) {
      updateMutation.mutate({ id: editingId, dto: payload });
    }
  };

  const sedes = sedesQuery.data ?? [];
  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestión de Sedes y Sucursales</h1>
          <p className="mt-1 text-sm text-slate-500">
            Administra los centros logísticos y puntos habilitados para admisión y reclamo en
            sucursal.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          Nueva sede
        </button>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {sedesQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(sedesQuery.error, 'Error al cargar sedes.')}
        />
      )}

      {sedesQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sedes.map((sede) => (
            <div
              key={sede.id_sede}
              className={`rounded-xl border p-5 shadow-sm transition-colors ${
                sede.activa
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-200 bg-slate-100/80 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      sede.activa ? 'bg-blue-50 text-blue-600' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {sede.nombre_comercial}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          sede.activa
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {sede.activa ? 'Activa' : 'Inactiva'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600">
                      {sede.ciudad}, {sede.departamento}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-400">#{sede.id_sede}</span>
              </div>

              <dl className="mt-4 space-y-1.5 text-xs text-slate-600">
                <div>
                  <span className="font-semibold text-slate-700">Dirección:</span> {sede.direccion}
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Teléfono:</span>{' '}
                  {sede.telefono_contacto}
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Horario:</span>{' '}
                  {sede.horario_atencion}
                </div>
              </dl>

              <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    updateMutation.mutate({
                      id: sede.id_sede,
                      dto: { activa: !sede.activa },
                    })
                  }
                  disabled={updateMutation.isPending}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    sede.activa
                      ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {sede.activa ? 'Desactivar' : 'Activar'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(sede)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'CREATE' ? 'Crear nueva sede' : `Editar sede #${editingId}`}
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
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nombre comercial
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.nombre_comercial}
                  onChange={(e) => setForm({ ...form, nombre_comercial: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Dirección</label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={form.direccion}
                  onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Ciudad</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={form.ciudad}
                    onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Departamento</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={form.departamento}
                    onChange={(e) => setForm({ ...form, departamento: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Teléfono</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={form.telefono_contacto}
                    onChange={(e) => setForm({ ...form, telefono_contacto: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Horario</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.horario_atencion}
                    onChange={(e) => setForm({ ...form, horario_atencion: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.activa)}
                  onChange={(e) => setForm({ ...form, activa: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Sede activa para operaciones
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
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
