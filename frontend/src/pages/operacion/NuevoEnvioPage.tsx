import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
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

  // Modal rápido para crear cliente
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

  // Al cambiar destinatario en DOMICILIO, si dirección está vacía, sugerimos la del cliente seleccionado
  const selectedDestinatario = useMemo(
    () => clientes.find((c) => c.dni_nit === dniDestinatario),
    [clientes, dniDestinatario],
  );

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
        <h1 className="text-2xl font-bold text-slate-900">Admisión de Nuevo Envío</h1>
        <p className="mt-1 text-sm text-slate-500">
          Emite una nueva guía con cálculo determinístico de flete y registro automático del
          Evento Cero (<span className="font-semibold">Admitido</span>).
        </p>
      </div>

      {receipt && (
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Comprobante de admisión generado
                </p>
                <h2 className="mt-0.5 font-mono text-2xl font-bold text-slate-900">
                  {receipt.numero_guia}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Admitido: {formatDateTime(receipt.fecha_admision)} • Destino:{' '}
                  {receipt.direccion_destino} ({receipt.ciudad_destino})
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white px-5 py-3 text-right ring-1 ring-emerald-200">
              <span className="block text-xs text-slate-500">Costo total facturado</span>
              <span className="text-2xl font-bold text-emerald-700">
                {formatCurrency(receipt.costo_total)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={`/operacion/envios/${encodeURIComponent(receipt.numero_guia)}`}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Ver detalle de la guía
            </Link>
            <button
              type="button"
              onClick={resetForNewShipment}
              className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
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
        {/* Columna principal */}
        <div className="space-y-6 lg:col-span-2">
          {/* Clientes */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-sm font-bold text-slate-900">
                1. Remitente y Destinatario
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={clienteSearch}
                  onChange={(e) => setClienteSearch(e.target.value)}
                  placeholder="Filtrar clientes por DNI o nombre..."
                  className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Remitente</label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickError(null);
                      setQuickClientTarget('REMITENTE');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Nuevo cliente
                  </button>
                </div>
                <select
                  required
                  value={dniRemitente}
                  onChange={(e) => setDniRemitente(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">Selecciona remitente...</option>
                  {clientes.map((c) => (
                    <option key={c.dni_nit} value={c.dni_nit}>
                      {c.nombres} {c.apellidos} ({c.dni_nit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Destinatario</label>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickError(null);
                      setQuickClientTarget('DESTINATARIO');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Nuevo cliente
                  </button>
                </div>
                <select
                  required
                  value={dniDestinatario}
                  onChange={(e) => handleSelectDestinatario(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">Selecciona destinatario...</option>
                  {clientes.map((c) => (
                    <option key={c.dni_nit} value={c.dni_nit}>
                      {c.nombres} {c.apellidos} ({c.dni_nit})
                    </option>
                  ))}
                </select>
                {selectedDestinatario && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Dir. registrada: {selectedDestinatario.direccion_residencia}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Ruta y Modalidad */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              2. Sede de Origen y Modalidad de Entrega
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Sede de admisión (origen)
                </label>
                {user?.rol === 'ADMINISTRADOR' ? (
                  <select
                    required
                    value={idSedeOrigen}
                    onChange={(e) => setIdSedeOrigen(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Modalidad de entrega
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(['DOMICILIO', 'SUCURSAL'] as const).map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => handleModalidadChange(mod)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        modalidad === mod
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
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
                <label className="block text-xs font-semibold text-slate-700">
                  Sede de destino (sucursal activa)
                </label>
                <select
                  required
                  value={idSedeDestino}
                  onChange={(e) => setIdSedeDestino(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">Selecciona sede destino...</option>
                  {sedesActivas.map((s) => (
                    <option key={s.id_sede} value={s.id_sede}>
                      {s.nombre_comercial} — {s.ciudad} ({s.direccion})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  La dirección y ciudad de destino se autocompletan desde la sede seleccionada.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Dirección de entrega
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Calle 33 # 74-15 Apto 402"
                    value={direccionDestino}
                    onChange={(e) => setDireccionDestino(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Ciudad de destino
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Medellín"
                    value={ciudadDestino}
                    onChange={(e) => setCiudadDestino(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Dimensiones y observación */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              3. Peso, Dimensiones y Valor Declarado
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Peso (kg)</label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={pesoKg}
                  onChange={(e) => setPesoKg(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Largo (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={largoCm}
                  onChange={(e) => setLargoCm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Ancho (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={anchoCm}
                  onChange={(e) => setAnchoCm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Alto (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  value={altoCm}
                  onChange={(e) => setAltoCm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-slate-700">Valor decl.</label>
                <input
                  type="number"
                  step="100"
                  min="0"
                  required
                  value={valorDeclarado}
                  onChange={(e) => setValorDeclarado(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Observación inicial de admisión (opcional)
              </label>
              <input
                type="text"
                value={observacionEstado}
                onChange={(e) => setObservacionEstado(e.target.value)}
                placeholder="Ej. Caja sellada con documentos o material frágil"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        </div>

        {/* Columna derecha: Cotización en vivo y emisión */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Calculator className="h-4 w-4 text-blue-600" />
              Cotización en vivo
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Verifica el desglose oficial calculado en base de datos antes de emitir la guía.
            </p>

            <button
              type="button"
              onClick={() => cotizarMutation.mutate()}
              disabled={cotizarMutation.isPending}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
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
              <div className="mt-4 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                <p className="font-semibold text-emerald-800">{cotizacion.nombre_tarifa}</p>
                <div className="flex justify-between text-slate-600">
                  <span>Peso real:</span>
                  <span className="font-semibold text-slate-900">
                    {formatDecimal(cotizacion.peso_real_kg, ' kg')}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Peso volumétrico:</span>
                  <span className="font-semibold text-slate-900">
                    {formatDecimal(cotizacion.peso_volumetrico_kg, ' kg')}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Peso facturable:</span>
                  <span className="font-bold text-blue-700">
                    {formatDecimal(cotizacion.peso_facturable_kg, ' kg')}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-emerald-200 pt-2">
                  <span className="font-semibold text-emerald-900">Total estimado:</span>
                  <span className="text-lg font-bold text-emerald-700">
                    {formatCurrency(cotizacion.costo_total)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={createEnvioMutation.isPending}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Registro rápido de {quickClientTarget === 'REMITENTE' ? 'remitente' : 'destinatario'}
              </h3>
              <button
                type="button"
                onClick={() => setQuickClientTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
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
                  <label className="block text-xs font-semibold text-slate-700">DNI / NIT</label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={quickForm.dni_nit}
                    onChange={(e) => setQuickForm({ ...quickForm, dni_nit: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Teléfono</label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={quickForm.telefono}
                    onChange={(e) => setQuickForm({ ...quickForm, telefono: e.target.value })}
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
                    value={quickForm.nombres}
                    onChange={(e) => setQuickForm({ ...quickForm, nombres: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Apellidos</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={quickForm.apellidos}
                    onChange={(e) => setQuickForm({ ...quickForm, apellidos: e.target.value })}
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
                  value={quickForm.correo}
                  onChange={(e) => setQuickForm({ ...quickForm, correo: e.target.value })}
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
                  value={quickForm.direccion_residencia}
                  onChange={(e) =>
                    setQuickForm({ ...quickForm, direccion_residencia: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickClientTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createQuickClientMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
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
