export const APP_ROLES = ['CLIENTE', 'EMPLEADO', 'ADMINISTRADOR'] as const;
export type AppRole = (typeof APP_ROLES)[number];

export const ESTADOS_ENVIO = [
  'Admitido',
  'En tránsito',
  'En reparto',
  'Entregado',
] as const;
export type EstadoEnvio = (typeof ESTADOS_ENVIO)[number];

export const MODALIDADES_ENTREGA = ['DOMICILIO', 'SUCURSAL'] as const;
export type ModalidadEntrega = (typeof MODALIDADES_ENTREGA)[number];

export const ESTADOS_LABORALES = [
  'ACTIVO',
  'INACTIVO',
  'VACACIONES',
  'SUSPENDIDO',
] as const;
export type EstadoLaboral = (typeof ESTADOS_LABORALES)[number];

export const ROLES_EMPLEADO = ['EMPLEADO', 'ADMINISTRADOR'] as const;
export type RolEmpleado = (typeof ROLES_EMPLEADO)[number];

export type NumericValue = number | string;

export interface ApiErrorPayload {
  statusCode?: number;
  error?: string;
  message?: string | string[];
  timestamp?: string;
  path?: string;
}

export interface AuthUser {
  dni_nit: string;
  correo: string;
  nombres: string;
  apellidos: string;
  rol: AppRole;
  id_sede: number | null;
}

export interface LoginDto {
  identificador: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

export interface RegisterClienteDto {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  dni_nit: string;
}

export interface UserProfile {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
  rol: AppRole;
  id_sede: number | null;
  fecha_registro?: string;
  cargo_operativo?: string;
  sede_nombre?: string;
  sede_ciudad?: string;
  estado_laboral?: EstadoLaboral;
}

export interface CotizarEnvioDto {
  peso_kg: number;
  largo_cm: number;
  ancho_cm: number;
  alto_cm: number;
  valor_declarado: number;
}

export interface CotizacionResponse {
  peso_real_kg: NumericValue;
  peso_volumetrico_kg: NumericValue;
  peso_facturable_kg: NumericValue;
  costo_total: NumericValue;
  nombre_tarifa: string;
}

export interface FilterEnviosDto {
  estado?: EstadoEnvio;
  search?: string;
}

/** Vista v_tracking_envio (rol_cliente) */
export interface TrackingEnvioRow {
  numero_guia: string;
  estado_actual: EstadoEnvio;
  fecha_admision: string;
  fecha_actualizacion: string;
  modalidad_entrega: ModalidadEntrega;
  direccion_destino: string;
  ciudad_destino: string;
  observacion_estado: string | null;
  dni_remitente: string;
  remitente_nombre: string;
  dni_destinatario: string;
  destinatario_nombre: string;
  id_sede_origen: number;
  sede_origen_nombre: string;
  sede_origen_ciudad: string;
  id_sede_actual: number;
  sede_actual_nombre: string;
  sede_actual_ciudad: string;
  id_sede_destino: number | null;
  sede_destino_nombre: string | null;
}

/** Vista v_envios_operacion (rol_empleado) */
export interface OperacionEnvioRow {
  numero_guia: string;
  estado_actual: EstadoEnvio;
  fecha_admision: string;
  fecha_actualizacion: string;
  modalidad_entrega: ModalidadEntrega;
  id_sede_origen: number;
  sede_origen_nombre: string;
  id_sede_actual: number;
  sede_actual_nombre: string;
  id_sede_destino: number | null;
  sede_destino_nombre: string | null;
  direccion_destino: string;
  ciudad_destino: string;
  dni_remitente: string;
  remitente_nombre: string;
  dni_destinatario: string;
  destinatario_nombre: string;
  peso_kg: NumericValue;
  largo_cm: NumericValue;
  ancho_cm: NumericValue;
  alto_cm: NumericValue;
  valor_declarado: NumericValue;
  costo_total: NumericValue;
  id_empleado_admision: string;
  id_empleado_actualizacion: string;
  observacion_estado: string | null;
}

/** Vista v_auditoria_envios (rol_administrador) */
export interface AuditoriaEnvioRow {
  numero_guia: string;
  estado_actual: EstadoEnvio;
  fecha_admision: string;
  fecha_actualizacion: string;
  modalidad_entrega: ModalidadEntrega;
  costo_total: NumericValue;
  valor_declarado: NumericValue;
  sede_origen: string;
  sede_actual: string;
  sede_destino: string | null;
  id_empleado_admision: string;
  empleado_admision_nombre: string;
  id_empleado_actualizacion: string;
  empleado_actualizacion_nombre: string;
  observacion_estado: string | null;
}

/** Unión flexible para detalle compartido entre Cliente, Empleado y Administrador */
export type EnvioDetalle = Partial<TrackingEnvioRow> &
  Partial<OperacionEnvioRow> &
  Partial<AuditoriaEnvioRow> & {
    numero_guia: string;
    estado_actual: EstadoEnvio;
    fecha_admision: string;
    fecha_actualizacion: string;
    modalidad_entrega: ModalidadEntrega;
    observacion_estado: string | null;
  };

export interface CreateEnvioDto {
  dni_remitente: string;
  dni_destinatario: string;
  id_sede_origen?: number;
  id_empleado_admision?: string;
  modalidad_entrega: ModalidadEntrega;
  id_sede_destino?: number | null;
  direccion_destino?: string;
  ciudad_destino?: string;
  peso_kg: number;
  largo_cm: number;
  ancho_cm: number;
  alto_cm: number;
  valor_declarado: number;
  observacion_estado?: string;
}

export interface CreateEnvioResponse {
  numero_guia: string;
  costo_total: NumericValue;
  estado_actual: EstadoEnvio;
  fecha_admision: string;
  direccion_destino: string;
  ciudad_destino: string;
  id_sede_origen: number;
  id_sede_actual: number;
}

export interface UpdateEstadoEnvioDto {
  estado: EstadoEnvio;
  observacion?: string;
}

export interface UpdateEstadoEnvioResponse {
  numero_guia: string;
  estado_actual: EstadoEnvio;
  fecha_actualizacion: string;
  id_sede_actual: number;
  id_empleado_actualizacion: string;
  observacion_estado: string | null;
}

export interface Cliente {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
  fecha_registro: string;
}

export interface CreateClienteDto {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
}

export interface UpdateClienteDto {
  nombres?: string;
  apellidos?: string;
  telefono?: string;
  correo?: string;
  direccion_residencia?: string;
}

export interface Sede {
  id_sede: number;
  nombre_comercial: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  telefono_contacto: string;
  horario_atencion: string;
  activa: boolean;
}

export interface CreateSedeDto {
  nombre_comercial: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  telefono_contacto: string;
  horario_atencion: string;
  activa?: boolean;
}

export interface UpdateSedeDto {
  nombre_comercial?: string;
  direccion?: string;
  ciudad?: string;
  departamento?: string;
  telefono_contacto?: string;
  horario_atencion?: string;
  activa?: boolean;
}

export interface Empleado {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
  cargo_operativo: string;
  id_sede: number;
  sede_nombre: string;
  sede_ciudad: string;
  estado_laboral: EstadoLaboral;
  rol: RolEmpleado;
  activo: boolean;
  ultimo_acceso: string | null;
}

export interface CreateEmpleadoDto {
  dni_nit: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion_residencia: string;
  cargo_operativo: string;
  id_sede: number;
  estado_laboral?: EstadoLaboral;
  rol?: RolEmpleado;
  password: string;
  activo?: boolean;
}

export interface UpdateEmpleadoDto {
  nombres?: string;
  apellidos?: string;
  telefono?: string;
  correo?: string;
  direccion_residencia?: string;
  cargo_operativo?: string;
  id_sede?: number;
  estado_laboral?: EstadoLaboral;
  rol?: RolEmpleado;
  activo?: boolean;
  password?: string;
}

export interface ParametroTarifa {
  id_tarifa: number;
  nombre_tarifa: string;
  tarifa_base: NumericValue;
  valor_por_kg: NumericValue;
  divisor_volumetrico: NumericValue;
  porcentaje_seguro: NumericValue;
  vigente: boolean;
  fecha_actualizacion: string;
}

export interface CreateTarifaDto {
  nombre_tarifa: string;
  tarifa_base: number;
  valor_por_kg: number;
  divisor_volumetrico?: number;
  porcentaje_seguro?: number;
  activar?: boolean;
}
