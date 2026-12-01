import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Loader2,
  PackagePlus,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/client';
import { clientesApi, enviosApi, sedesApi } from '../../api/endpoints';
import type {
  Cliente,
  CotizacionResponse,
  CreateClienteDto,
  CreateEnvioDto,
  CreateEnvioResponse,
  ModalidadEntrega,
} from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { formatCurrency, formatDateTime, formatDecimal } from '../../utils/format';

export function NuevoEnvioPage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();

  const [clienteSearch, setClienteSearch] = useState('');
  const [dniRemitente, setDniRemitente] = useState('');
  const [dniDestinatario, setDniDestinatario] = useState('');

  const [idSedeOrigen, setIdSedeOrigen] = useState<string>(
    user?.id_sede ? String(user.id_sede) : '',
  );
  const [modalidad, setModalidad] = useState<ModalidadEntrega>('DOMICILIO');
  const [idSedeDestino, setIdSedeDestino] = useState<string>('');
  const [direccionDestino, setDireccionDestino] = useState('');
  const [ciudadDestino, setCiudadDestino] = useState('');

  const [pesoKg, setPesoKg] = useState('2.5');
  const [largoCm, setLargoCm] = useState('30');
  const [anchoCm, setAnchoCm] = useState('20');
  const [altoCm, setAltoCm] = useState('15');
  const [valorDeclarado, setValorDeclarado] = useState('150000');
  const [observacionEstado, setObservacionEstado] = useState('');

  const [cotizacion, setCotizacion] = useState<CotizacionResponse | null>(null);
  const [cotizacionError, setCotizacionError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<CreateEnvioResponse | null>(null);

  const [quickClientTarget, setQuickClientTarget] = useState<'REMITENTE' | 'DESTINATARIO' | null>(
    null,
  );
  const [quickForm, setQuickForm] = useState<CreateClienteDto>({
    dni_nit: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    correo: '',
    direccion_residencia: '',
  });
  const [quickError, setQuickError] = useState<string | null>(null);

  const clientesQuery = useQuery({
    queryKey: ['clientes-select', clienteSearch],
    queryFn: () => clientesApi.list(clienteSearch.trim() || undefined),
  });

  const sedesActivasQuery = useQuery({
    queryKey: ['sedes-activas'],
    queryFn: () => sedesApi.listActivas(),
  });

  const sedesActivas = sedesActivasQuery.data ?? [];
  const clientes = clientesQuery.data ?? [];

  useEffect(() => {
    if (!idSedeOrigen && sedesActivas.length > 0) {
      setIdSedeOrigen(String(user?.id_sede ?? sedesActivas[0].id_sede));
    }
  }, [idSedeOrigen, sedesActivas, user?.id_sede]);

  const selectedDestinatario = useMemo(
    () => clientes.find((c) => c.dni_nit === dniDestinatario),
    [clientes, dniDestinatario],
  );

  const sameSenderRecipient =
    Boolean(dniRemitente) && Boolean(dniDestinatario) && dniRemitente === dniDestinatario;

  const cotizarMutation = useMutation({
    mutationFn: () =>
      enviosApi.cotizar({
        peso_kg: Number(pesoKg),
        largo_cm: Number(largoCm),
        ancho_cm: Number(anchoCm),
        alto_cm: Number(altoCm),
        valor_declarado: Number(valorDeclarado),
      }),
    onSuccess: (data) => {
      setCotizacion(data);
      setCotizacionError(null);
    },
    onError: (err) => {
      setCotizacion(null);
      setCotizacionError(extractErrorMessage(err));
    },
  });

  const createEnvioMutation = useMutation({
    mutationFn: (dto: CreateEnvioDto) => enviosApi.create(dto),
    onSuccess: (created) => {
      setReceipt(created);
      setSubmitError(null);
      queryClient.invalidateQueries({ queryKey: ['operacion-envios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria-envios'] });
      queryClient.invalidateQueries({ queryKey: ['auditoria-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['cliente-envios'] });
    },
    onError: (err) => {
      setSubmitError(extractErrorMessage(err));
    },
  });

  const createQuickClientMutation = useMutation({
    mutationFn: (dto: CreateClienteDto) => clientesApi.create(dto),
    onSuccess: (created: Cliente) => {
      queryClient.invalidateQueries({ queryKey: ['clientes-select'] });
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      if (quickClientTarget === 'REMITENTE') {
        setDniRemitente(created.dni_nit);
      } else if (quickClientTarget === 'DESTINATARIO') {
        setDniDestinatario(created.dni_nit);
        if (modalidad === 'DOMICILIO' && !direccionDestino) {
          setDireccionDestino(created.direccion_residencia);
        }
      }
      setQuickClientTarget(null);
      setQuickError(null);
      setQuickForm({
        dni_nit: '',
        nombres: '',
        apellidos: '',
        telefono: '',
        correo: '',
        direccion_residencia: '',
      });
    },
    onError: (err) => {
      setQuickError(extractErrorMessage(err));
    },
  });

  const handleSelectDestinatario = (dni: string) => {
    setDniDestinatario(dni);
    const found = clientes.find((c) => c.dni_nit === dni);
    if (found && modalidad === 'DOMICILIO' && !direccionDestino) {
      setDireccionDestino(found.direccion_residencia);
    }
  };

  const handleModalidadChange = (mod: ModalidadEntrega) => {
    setModalidad(mod);
    if (mod === 'SUCURSAL') {
      setDireccionDestino('');
      setCiudadDestino('');
    } else {
      setIdSedeDestino('');
      if (selectedDestinatario && !direccionDestino) {
        setDireccionDestino(selectedDestinatario.direccion_residencia);
      }
    }
  };

  const handleSubmitEnvio = (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!dniRemitente || !dniDestinatario) {
      setSubmitError('Debes seleccionar un remitente y un destinatario.');
      return;
    }

    if (dniRemitente.trim() === dniDestinatario.trim()) {
      setSubmitError('El remitente y el destinatario deben tener un DNI/NIT distinto.');
      return;
    }

    const dto: CreateEnvioDto = {
      dni_remitente: dniRemitente,
      dni_destinatario: dniDestinatario,
      modalidad_entrega: modalidad,
      peso_kg: Number(pesoKg),
      largo_cm: Number(largoCm),
      ancho_cm: Number(anchoCm),
      alto_cm: Number(altoCm),
      valor_declarado: Number(valorDeclarado),
    };

    if (user?.rol === 'ADMINISTRADOR' && idSedeOrigen) {
      dto.id_sede_origen = Number(idSedeOrigen);
    }

    if (modalidad === 'SUCURSAL') {
      if (!idSedeDestino) {
        setSubmitError('Debes seleccionar la sucursal de destino.');
        return;
      }
      dto.id_sede_destino = Number(idSedeDestino);
    } else {
      dto.direccion_destino = direccionDestino.trim();
      dto.ciudad_destino = ciudadDestino.trim();
    }

    if (observacionEstado.trim()) {
      dto.observacion_estado = observacionEstado.trim();
    }

    createEnvioMutation.mutate(dto);
  };

  const handleQuickClientSubmit = (e: FormEvent) => {
    e.preventDefault();
    setQuickError(null);
    createQuickClientMutation.mutate({
      dni_nit: quickForm.dni_nit.trim(),
      nombres: quickForm.nombres.trim(),
      apellidos: quickForm.apellidos.trim(),
      telefono: quickForm.telefono.trim(),
      correo: quickForm.correo.trim(),
      direccion_residencia: quickForm.direccion_residencia.trim(),
    });
  };

  const resetForNewShipment = () => {
    setReceipt(null);
    setObservacionEstado('');
    setCotizacion(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-block rounded-sm bg-[#27272a] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4edea3]">
          ADMISIÓN DE ENCOMIENDAS
        </span>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0d0e15] sm:text-3xl">
          Admisión de Nuevo Envío
        </h1>
      </div>

      {receipt && (
        <div className="rounded-lg border border-[#10b981]/50 bg-[#121215] p-6 text-[#f4f4f5] shadow-md">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#10b981] text-[#0d0e15]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4edea3]">
                  Comprobante de admisión generado
                </p>
                <h2 className="mt-0.5 font-mono text-2xl font-bold text-white">
                  {receipt.numero_guia}
                </h2>
                <p className="mt-1 text-xs text-[#a1a1aa]">
                  Admitido: {formatDateTime(receipt.fecha_admision)} • Destino:{' '}
                  {receipt.direccion_destino} ({receipt.ciudad_destino})
                </p>
              </div>
            </div>

            <div className="rounded-md border border-[#27272a] bg-[#18181b] px-5 py-3 text-right">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#a1a1aa]">
                Costo total facturado
              </span>
              <span className="font-mono text-2xl font-bold text-[#4edea3]">
                {formatCurrency(receipt.costo_total)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={`/operacion/envios/${encodeURIComponent(receipt.numero_guia)}`}
              className="rounded-md bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399]"
            >
              Ver detalle de la guía
            </Link>
            <button
              type="button"
              onClick={resetForNewShipment}
              className="rounded-md border border-[#27272a] bg-[#18181b] px-4 py-2 text-xs font-semibold text-[#e4e4e7] hover:bg-[#27272a]"
            >
              Registrar otro envío
            </button>
          </div>
        </div>
      )}

      {submitError && (
        <FeedbackBanner
          type="error"
          message={submitError}
          onDismiss={() => setSubmitError(null)}
        />
      )}

      <form onSubmit={handleSubmitEnvio} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* 1. Clientes */}
          <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-sm font-bold text-[#0d0e15]">
                1. Remitente y Destinatario
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717a]" />
                <input
                  type="text"
                  value={clienteSearch}
                  onChange={(e) => setClienteSearch(e.target.value)}
                  placeholder="Filtrar clientes por DNI o nombre..."
                  className="w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] py-1.5 pl-9 pr-3 text-xs focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#27272a]">Remitente</label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickError(null);
                      setQuickClientTarget('REMITENTE');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:text-[#047857]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Nuevo cliente
                  </button>
                </div>
                <select
                  required
                  value={dniRemitente}
                  onChange={(e) => setDniRemitente(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                >
                  <option value="">Selecciona remitente...</option>
                  {clientes.map((c) => {
                    const isDest = Boolean(dniDestinatario) && c.dni_nit === dniDestinatario;
                    return (
                      <option key={c.dni_nit} value={c.dni_nit} disabled={isDest}>
                        {c.nombres} {c.apellidos} ({c.dni_nit})
                        {isDest ? ' — Ya es destinatario' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#27272a]">Destinatario</label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickError(null);
                      setQuickClientTarget('DESTINATARIO');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:text-[#047857]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Nuevo cliente
                  </button>
                </div>
                <select
                  required
                  value={dniDestinatario}
                  onChange={(e) => handleSelectDestinatario(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                >
                  <option value="">Selecciona destinatario...</option>
                  {clientes.map((c) => {
                    const isRem = Boolean(dniRemitente) && c.dni_nit === dniRemitente;
                    return (
                      <option key={c.dni_nit} value={c.dni_nit} disabled={isRem}>
                        {c.nombres} {c.apellidos} ({c.dni_nit})
                        {isRem ? ' — Ya es remitente' : ''}
                      </option>
                    );
                  })}
                </select>
                {selectedDestinatario && (
                  <p className="mt-1 text-[11px] text-[#71717a]">
                    Dir. registrada: {selectedDestinatario.direccion_residencia}
                  </p>
                )}
              </div>
            </div>

            {sameSenderRecipient && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                El remitente y el destinatario deben tener un DNI/NIT distinto.
              </div>
            )}
          </div>

          {/* 2. Ruta y Modalidad */}
          <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#0d0e15]">
              2. Sede de Origen y Modalidad de Entrega
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#27272a]">
                  Sede de admisión (origen)
                </label>
                {user?.rol === 'ADMINISTRADOR' ? (
                  <select
                    required
                    value={idSedeOrigen}
                    onChange={(e) => setIdSedeOrigen(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  >
                    {sedesActivas.map((s) => (
                      <option key={s.id_sede} value={s.id_sede}>
                        {s.nombre_comercial} ({s.ciudad})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value={
                      profile?.sede_nombre
                        ? `${profile.sede_nombre} (${profile.sede_ciudad ?? ''})`
                        : `Sede asignada #${user?.id_sede ?? ''}`
                    }
                    className="mt-1.5 w-full rounded-md border border-[#e8e5df] bg-[#efece3] px-3 py-2 text-sm text-[#52525b]"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#27272a]">
                  Modalidad de entrega
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(['DOMICILIO', 'SUCURSAL'] as const).map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => handleModalidadChange(mod)}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                        modalidad === mod
                          ? 'border-[#10b981] bg-[#e8f8f1] text-[#065f46]'
                          : 'border-[#d6d3cb] bg-[#faf8f2] text-[#52525b] hover:bg-[#efece3]'
                      }`}
                    >
                      {mod === 'DOMICILIO' ? 'A Domicilio' : 'Reclamo en Sucursal'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {modalidad === 'SUCURSAL' ? (
              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#27272a]">
                  Sede de destino (sucursal activa)
                </label>
                <select
                  required
                  value={idSedeDestino}
                  onChange={(e) => setIdSedeDestino(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                >
                  <option value="">Selecciona sede destino...</option>
                  {sedesActivas.map((s) => (
                    <option key={s.id_sede} value={s.id_sede}>
                      {s.nombre_comercial} — {s.ciudad} ({s.direccion})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#71717a]">
                  La dirección y ciudad de destino se toman automáticamente de la sucursal
                  seleccionada.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">
                    Dirección de entrega
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Calle 33 # 74-15 Apto 402"
                    value={direccionDestino}
                    onChange={(e) => setDireccionDestino(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">
                    Ciudad de destino
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Medellín"
                    value={ciudadDestino}
                    onChange={(e) => setCiudadDestino(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Dimensiones y observación */}
          <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#0d0e15]">
              3. Peso, Dimensiones y Valor Declarado
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525b]">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={pesoKg}
                  onChange={(e) => setPesoKg(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525b]">
                  Largo (cm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={largoCm}
                  onChange={(e) => setLargoCm(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525b]">
                  Ancho (cm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={anchoCm}
                  onChange={(e) => setAnchoCm(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525b]">
                  Alto (cm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={altoCm}
                  onChange={(e) => setAltoCm(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#52525b]">
                  Valor decl.
                </label>
                <input
                  type="number"
                  step="100"
                  min="0"
                  required
                  value={valorDeclarado}
                  onChange={(e) => setValorDeclarado(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#27272a]">
                Observación inicial de admisión (opcional)
              </label>
              <input
                type="text"
                value={observacionEstado}
                onChange={(e) => setObservacionEstado(e.target.value)}
                placeholder="Ej. Caja sellada con documentos o material frágil"
                className="mt-1.5 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm focus:border-[#10b981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10b981]/20"
              />
            </div>
          </div>
        </div>

        {/* Columna derecha */}
        <div className="space-y-6">
          <div className="rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#0d0e15]">
              <Calculator className="h-4 w-4 text-[#059669]" />
              Cotización en vivo
            </h2>
            <p className="mt-1 text-xs text-[#52525b]">
              Verifica el desglose del flete con la tarifa vigente antes de emitir la guía.
            </p>

            <button
              type="button"
              onClick={() => cotizarMutation.mutate()}
              disabled={cotizarMutation.isPending}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-[#d6d3cb] bg-[#efece3] px-4 py-2 text-xs font-semibold text-[#065f46] hover:bg-[#e8e5df] disabled:opacity-60"
            >
              {cotizarMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="h-4 w-4" />
              )}
              Calcular flete ahora
            </button>

            {cotizacionError && (
              <p className="mt-3 text-xs font-medium text-rose-600">{cotizacionError}</p>
            )}

            {cotizacion && (
              <div className="mt-4 space-y-2 rounded-md border border-[#27272a] bg-[#121215] p-4 text-xs text-[#f4f4f5]">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34d399]">
                  {cotizacion.nombre_tarifa}
                </p>
                <div className="flex justify-between text-[#a1a1aa]">
                  <span>Peso real:</span>
                  <span className="font-mono font-semibold text-[#f4f4f5]">
                    {formatDecimal(cotizacion.peso_real_kg, ' kg')}
                  </span>
                </div>
                <div className="flex justify-between text-[#a1a1aa]">
                  <span>Peso volumétrico:</span>
                  <span className="font-mono font-semibold text-[#f4f4f5]">
                    {formatDecimal(cotizacion.peso_volumetrico_kg, ' kg')}
                  </span>
                </div>
                <div className="flex justify-between text-[#a1a1aa]">
                  <span>Peso facturable:</span>
                  <span className="font-mono font-bold text-[#34d399]">
                    {formatDecimal(cotizacion.peso_facturable_kg, ' kg')}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#27272a] pt-2.5">
                  <span className="font-semibold text-[#e4e4e7]">Total estimado:</span>
                  <span className="font-mono text-lg font-bold text-[#4edea3]">
                    {formatCurrency(cotizacion.costo_total)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={createEnvioMutation.isPending || sameSenderRecipient}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-[#10b981] px-4 py-3 text-sm font-semibold text-[#0d0e15] shadow-sm transition-colors hover:bg-[#34d399] disabled:opacity-50"
            >
              {createEnvioMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PackagePlus className="h-4 w-4" />
              )}
              Emitir guía de envío
            </button>
          </div>
        </div>
      </form>

      {/* Modal rápido para registrar cliente */}
      {quickClientTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0e15]/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[#e8e5df] bg-[#fffdf9] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e8e5df] pb-3">
              <h3 className="text-base font-bold text-[#0d0e15]">
                Registro rápido de{' '}
                {quickClientTarget === 'REMITENTE' ? 'remitente' : 'destinatario'}
              </h3>
              <button
                type="button"
                onClick={() => setQuickClientTarget(null)}
                className="rounded p-1 text-[#71717a] hover:bg-[#efece3] hover:text-[#0d0e15]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {quickError && (
              <div className="mt-3">
                <FeedbackBanner
                  type="error"
                  message={quickError}
                  onDismiss={() => setQuickError(null)}
                />
              </div>
            )}

            <form onSubmit={handleQuickClientSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">DNI / NIT</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={quickForm.dni_nit}
                    onChange={(e) => setQuickForm({ ...quickForm, dni_nit: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">Teléfono</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={quickForm.telefono}
                    onChange={(e) => setQuickForm({ ...quickForm, telefono: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">Nombres</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={quickForm.nombres}
                    onChange={(e) => setQuickForm({ ...quickForm, nombres: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#27272a]">Apellidos</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={quickForm.apellidos}
                    onChange={(e) => setQuickForm({ ...quickForm, apellidos: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#27272a]">Correo</label>
                <input
                  type="email"
                  required
                  maxLength={150}
                  value={quickForm.correo}
                  onChange={(e) => setQuickForm({ ...quickForm, correo: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#27272a]">
                  Dirección de residencia
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={quickForm.direccion_residencia}
                  onChange={(e) =>
                    setQuickForm({ ...quickForm, direccion_residencia: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#d6d3cb] bg-[#faf8f2] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickClientTarget(null)}
                  className="rounded-md border border-[#d6d3cb] px-4 py-2 text-xs font-semibold text-[#52525b]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createQuickClientMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#0d0e15] hover:bg-[#34d399] disabled:opacity-60"
                >
                  {createQuickClientMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Guardar y seleccionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
