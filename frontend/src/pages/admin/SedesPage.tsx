import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Clock,
  Edit3,
  Loader2,
  MapPin,
  Phone,
  PlusCircle,
  Power,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../api/client';
import { sedesApi } from '../../api/endpoints';
import type { CreateSedeDto, Sede, UpdateSedeDto } from '../../api/types';
import { FeedbackBanner } from '../../components/FeedbackBanner';

const DIAS_PRESETS = ['Lun.-Vie.', 'Lun.-Sáb.', 'Lun.-Dom.', 'Sáb.-Dom.'];

function padTime(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

function parseHorario(raw: string): {
  dias: string;
  horaInicio: string;
  horaFin: string;
  horarioEspecial: boolean;
  textoEspecial: string;
} {
  const trimmed = raw.trim();
  const match = trimmed.match(
    /^(?:([A-Za-zÁÉÍÓÚáéíóú.\- ]+?)\s+)?(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/,
  );

  if (match) {
    return {
      dias: (match[1] ?? '').trim() || 'Lun.-Vie.',
      horaInicio: padTime(match[2]),
      horaFin: padTime(match[3]),
      horarioEspecial: false,
      textoEspecial: '',
    };
  }

  if (!trimmed) {
    return {
      dias: 'Lun.-Vie.',
      horaInicio: '08:00',
      horaFin: '18:00',
      horarioEspecial: false,
      textoEspecial: '',
    };
  }

  return {
    dias: 'Lun.-Vie.',
    horaInicio: '08:00',
    horaFin: '18:00',
    horarioEspecial: true,
    textoEspecial: trimmed,
  };
}

export function SedesPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<'TODAS' | 'ACTIVAS' | 'INACTIVAS'>('TODAS');

  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT' | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<CreateSedeDto, 'horario_atencion'>>({
    nombre_comercial: '',
    direccion: '',
    ciudad: '',
    departamento: '',
    telefono_contacto: '',
    activa: true,
  });

  const [diasTrabajo, setDiasTrabajo] = useState('Lun.-Vie.');
  const [horaInicio, setHoraInicio] = useState('08:00');
  const [horaFin, setHoraFin] = useState('18:00');
  const [horarioEspecial, setHorarioEspecial] = useState(false);
  const [textoEspecial, setTextoEspecial] = useState('');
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
      activa: true,
    });
    setDiasTrabajo('Lun.-Vie.');
    setHoraInicio('08:00');
    setHoraFin('18:00');
    setHorarioEspecial(false);
    setTextoEspecial('');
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
      activa: sede.activa,
    });
    const parsed = parseHorario(sede.horario_atencion);
    setDiasTrabajo(parsed.dias);
    setHoraInicio(parsed.horaInicio);
    setHoraFin(parsed.horaFin);
    setHorarioEspecial(parsed.horarioEspecial);
    setTextoEspecial(parsed.textoEspecial);
    setModalMode('EDIT');
  };

  const horarioFormateado = useMemo(() => {
    if (horarioEspecial) {
      return textoEspecial.trim();
    }
    return `${diasTrabajo.trim()} ${horaInicio}-${horaFin}`.trim();
  }, [horarioEspecial, textoEspecial, diasTrabajo, horaInicio, horaFin]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!horarioEspecial) {
      if (!diasTrabajo.trim()) {
        setModalError('Debes indicar los días de trabajo (ejemplo: Lun.-Vie.).');
        return;
      }
      if (!horaInicio || !horaFin || horaInicio >= horaFin) {
        setModalError('La hora de apertura debe ser menor que la hora de cierre (ej. 08:00-18:00).');
        return;
      }
    } else if (!textoEspecial.trim()) {
      setModalError('Debes indicar una descripción para el horario especial.');
      return;
    }

    const payload: CreateSedeDto = {
      nombre_comercial: form.nombre_comercial.trim(),
      direccion: form.direccion.trim(),
      ciudad: form.ciudad.trim(),
      departamento: form.departamento.trim(),
      telefono_contacto: form.telefono_contacto.trim(),
      horario_atencion: horarioFormateado,
      activa: Boolean(form.activa),
    };

    if (modalMode === 'CREATE') {
      createMutation.mutate(payload);
    } else if (modalMode === 'EDIT' && editingId !== null) {
      updateMutation.mutate({ id: editingId, dto: payload });
    }
  };

  const sedes = sedesQuery.data ?? [];
  const filteredSedes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sedes.filter((s) => {
      if (estadoFilter === 'ACTIVAS' && !s.activa) return false;
      if (estadoFilter === 'INACTIVAS' && s.activa) return false;
      if (!q) return true;
      return (
        String(s.id_sede).includes(q) ||
        s.nombre_comercial.toLowerCase().includes(q) ||
        s.ciudad.toLowerCase().includes(q) ||
        s.departamento.toLowerCase().includes(q) ||
        s.direccion.toLowerCase().includes(q)
      );
    });
  }, [sedes, search, estadoFilter]);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-5">
      {/* Encabezado estilo Esmeralda & Carbón */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded-sm bg-[#27272a] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4edea3]">
              RED NACIONAL • NODOS OPERATIVOS
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#71717a]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
              {sedes.filter((s) => s.activa).length} activas
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0d0e15] sm:text-3xl">
            Gestión de Sedes y Sucursales
          </h1>
          <p className="mt-1 text-sm text-[#52525b]">
            Administra los centros logísticos, agencias y puntos habilitados para admisión y reclamo
            en sucursal.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-sm bg-[#10b981] px-4 py-2.5 font-mono text-xs font-semibold text-[#00422b] shadow-sm transition-colors hover:bg-[#34d399]"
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

      {/* Consola oscura de búsqueda y filtros */}
      <div className="flex flex-col gap-2 rounded-sm bg-[#0d0e15] p-2 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código de sede, ciudad, departamento o dirección..."
            className="h-9 w-full rounded-sm bg-[#1a1b22] pl-9 pr-3 text-xs text-[#e3e1ec] placeholder:text-[#71717a] focus:outline-none focus:ring-1 focus:ring-[#10b981]"
          />
        </div>

        <div className="flex items-center gap-2 rounded-sm bg-[#1a1b22] px-3 py-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
            ESTADO:
          </span>
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value as 'TODAS' | 'ACTIVAS' | 'INACTIVAS')}
            className="bg-transparent font-mono text-xs text-[#e3e1ec] focus:outline-none"
          >
            <option value="TODAS" className="bg-[#1a1b22]">
              Todas las sedes
            </option>
            <option value="ACTIVAS" className="bg-[#1a1b22]">
              Solo Activas
            </option>
            <option value="INACTIVAS" className="bg-[#1a1b22]">
              Inactivas
            </option>
          </select>
        </div>
      </div>

      {sedesQuery.isError && (
        <FeedbackBanner
          type="error"
          message={extractErrorMessage(sedesQuery.error, 'Error al cargar sedes.')}
        />
      )}

      {sedesQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-sm border border-[#e8e5df] bg-[#fffdf9] py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[#10b981]" />
        </div>
      ) : filteredSedes.length === 0 ? (
        <div className="rounded-sm border border-dashed border-[#d6d3cb] bg-[#fffdf9] py-14 text-center">
          <Building2 className="mx-auto h-10 w-10 text-[#a1a1aa]" />
          <p className="mt-3 text-sm font-semibold text-[#27272a]">
            No se encontraron sedes con los filtros actuales
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredSedes.map((sede) => (
            <article
              key={sede.id_sede}
              className="flex flex-col justify-between gap-4 rounded-sm border border-[#27272a] bg-[#0d0e15] p-4 text-[#e3e1ec] shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm ${
                        sede.activa
                          ? 'bg-[#10b981]/20 text-[#4edea3]'
                          : 'bg-[#27272a] text-[#a1a1aa]'
                      }`}
                    >
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-bold tracking-tight text-[#f4f4f5]">
                          {sede.nombre_comercial}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                            sede.activa
                              ? 'bg-[#10b981]/20 text-[#4edea3]'
                              : 'bg-[#27272a] text-[#a1a1aa]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              sede.activa ? 'bg-[#4edea3]' : 'bg-[#71717a]'
                            }`}
                          />
                          {sede.activa ? 'ACTIVA' : 'INACTIVA'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#a1a1aa]">
                        {sede.ciudad}, {sede.departamento}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-sm bg-[#1a1b22] px-2 py-1 font-mono text-[11px] font-semibold text-[#a1a1aa]">
                    #{sede.id_sede}
                  </span>
                </div>

                <dl className="mt-4 space-y-2 rounded-sm bg-[#18181b] p-3 text-xs">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71717a]" />
                    <div>
                      <dt className="inline font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                        Dirección:{' '}
                      </dt>
                      <dd className="inline text-[#e4e4e7]">{sede.direccion}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71717a]" />
                    <div>
                      <dt className="inline font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                        Teléfono:{' '}
                      </dt>
                      <dd className="inline font-mono text-[#e4e4e7]">{sede.telefono_contacto}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71717a]" />
                    <div>
                      <dt className="inline font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                        Horario:{' '}
                      </dt>
                      <dd
                        className={`inline font-mono ${
                          sede.activa ? 'text-[#34d399]' : 'text-amber-300'
                        }`}
                      >
                        {sede.horario_atencion}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#27272a] pt-3">
                <button
                  type="button"
                  onClick={() =>
                    updateMutation.mutate({
                      id: sede.id_sede,
                      dto: { activa: !sede.activa },
                    })
                  }
                  disabled={updateMutation.isPending}
                  className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    sede.activa
                      ? 'border border-[#27272a] bg-[#18181b] text-[#d4d4d8] hover:border-amber-500/40 hover:text-amber-300'
                      : 'bg-[#10b981] text-[#00422b] hover:bg-[#34d399]'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {sede.activa ? 'Desactivar' : 'Activar'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(sede)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#27272a] bg-[#18181b] px-3 py-1.5 font-mono text-xs font-semibold text-[#e4e4e7] hover:bg-[#27272a]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0d0e15]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e8e5df] pb-3">
              <h3 className="text-base font-bold text-[#0d0e15]">
                {modalMode === 'CREATE' ? 'Crear nueva sede' : `Editar sede #${editingId}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded p-1 text-[#71717a] hover:bg-[#efece3] hover:text-[#0d0e15]"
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

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#27272a]">
                  Nombre comercial
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="Ej. Sucursal Pereira Centro"
                  value={form.nombre_comercial}
                  onChange={(e) => setForm({ ...form, nombre_comercial: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#27272a]">Dirección</label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  placeholder="Ej. Av. 30 de Agosto # 50-16"
                  value={form.direccion}
                  onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">Ciudad</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={form.ciudad}
                    onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">Departamento</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={form.departamento}
                    onChange={(e) => setForm({ ...form, departamento: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#27272a]">Teléfono</label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  placeholder="Ej. 3106463071"
                  value={form.telefono_contacto}
                  onChange={(e) => setForm({ ...form, telefono_contacto: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>

              {/* Días de trabajo y Horario con formato guiado */}
              <div className="rounded-md border border-[#e8e5df] bg-[#faf8f2] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0d0e15]">
                    Días de trabajo y horario de atención
                  </span>
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#52525b]">
                    <input
                      type="checkbox"
                      checked={horarioEspecial}
                      onChange={(e) => setHorarioEspecial(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#d6d3cb] text-[#10b981]"
                    />
                    Texto especial
                  </label>
                </div>

                {horarioEspecial ? (
                  <div className="mt-2.5">
                    <label className="block text-[11px] font-medium text-[#52525b]">
                      Descripción de horario (ej. Cerrada temporalmente)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      placeholder="Cerrada temporalmente"
                      value={textoEspecial}
                      onChange={(e) => setTextoEspecial(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-white px-3 py-2 text-sm focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                    />
                  </div>
                ) : (
                  <div className="mt-2.5 space-y-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <label className="text-[11px] font-semibold text-[#27272a]">
                          Días laborales <span className="font-normal text-[#71717a]">(ej. Lun.-Vie.)</span>
                        </label>
                        <div className="flex flex-wrap gap-1">
                          {DIAS_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setDiasTrabajo(preset)}
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                                diasTrabajo === preset
                                  ? 'bg-[#10b981] text-[#0d0e15]'
                                  : 'bg-[#efece3] text-[#52525b] hover:bg-[#e8e5df]'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        placeholder="Lun.-Vie."
                        value={diasTrabajo}
                        onChange={(e) => setDiasTrabajo(e.target.value)}
                        className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-white px-3 py-1.5 font-mono text-sm focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#27272a]">
                          Hora apertura <span className="font-normal text-[#71717a]">(ej. 08:00)</span>
                        </label>
                        <input
                          type="time"
                          required
                          value={horaInicio}
                          onChange={(e) => setHoraInicio(e.target.value)}
                          className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-white px-3 py-1.5 font-mono text-sm focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#27272a]">
                          Hora cierre <span className="font-normal text-[#71717a]">(ej. 18:00)</span>
                        </label>
                        <input
                          type="time"
                          required
                          value={horaFin}
                          onChange={(e) => setHoraFin(e.target.value)}
                          className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-white px-3 py-1.5 font-mono text-sm focus:border-[#10b981] focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded bg-[#18181b] px-3 py-1.5 text-[11px]">
                      <span className="text-[#a1a1aa]">Vista previa guardada:</span>
                      <span className="font-mono font-semibold text-[#34d399]">
                        {horarioFormateado || '—'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-[#27272a]">
                <input
                  type="checkbox"
                  checked={Boolean(form.activa)}
                  onChange={(e) => setForm({ ...form, activa: e.target.checked })}
                  className="h-4 w-4 rounded border-[#d6d3cb] text-[#10b981]"
                />
                Sede activa para operaciones
              </label>

              <div className="flex justify-end gap-2 border-t border-[#e8e5df] pt-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-md border border-[#d6d3cb] px-4 py-2 text-xs font-semibold text-[#52525b] hover:bg-[#efece3]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399] disabled:opacity-60"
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
