import { apiRequest } from './client';
import type {
  AuditoriaEnvioRow,
  Cliente,
  CotizacionResponse,
  CotizarEnvioDto,
  CreateClienteDto,
  CreateEmpleadoDto,
  CreateEnvioDto,
  CreateEnvioResponse,
  CreateSedeDto,
  CreateTarifaDto,
  Empleado,
  EnvioDetalle,
  FilterEnviosDto,
  LoginDto,
  LoginResponse,
  OperacionEnvioRow,
  ParametroTarifa,
  RegisterClienteDto,
  RegisterResponse,
  Sede,
  TrackingEnvioRow,
  UpdateClienteDto,
  UpdateEmpleadoDto,
  UpdateEstadoEnvioDto,
  UpdateEstadoEnvioResponse,
  UpdateSedeDto,
  UserProfile,
} from './types';

export const authApi = {
  login: (dto: LoginDto) =>
    apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: dto,
      skipAuth: true,
    }),

  register: (dto: RegisterClienteDto) =>
    apiRequest<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: dto,
      skipAuth: true,
    }),

  me: () => apiRequest<UserProfile>('/auth/me'),
};

export const enviosApi = {
  cotizar: (dto: CotizarEnvioDto) =>
    apiRequest<CotizacionResponse>('/envios/cotizar', {
      query: {
        peso_kg: dto.peso_kg,
        largo_cm: dto.largo_cm,
        ancho_cm: dto.ancho_cm,
        alto_cm: dto.alto_cm,
        valor_declarado: dto.valor_declarado,
      },
    }),

  listTracking: (filters?: FilterEnviosDto) =>
    apiRequest<TrackingEnvioRow[]>('/envios', {
      query: {
        estado: filters?.estado,
        search: filters?.search,
      },
    }),

  listOperacion: (filters?: FilterEnviosDto) =>
    apiRequest<OperacionEnvioRow[]>('/envios', {
      query: {
        estado: filters?.estado,
        search: filters?.search,
      },
    }),

  listAuditoria: (filters?: FilterEnviosDto) =>
    apiRequest<AuditoriaEnvioRow[]>('/envios', {
      query: {
        estado: filters?.estado,
        search: filters?.search,
      },
    }),

  getByGuia: (numeroGuia: string) =>
    apiRequest<EnvioDetalle>(`/envios/${encodeURIComponent(numeroGuia)}`),

  create: (dto: CreateEnvioDto) =>
    apiRequest<CreateEnvioResponse>('/envios', {
      method: 'POST',
      body: dto,
    }),

  updateEstado: (numeroGuia: string, dto: UpdateEstadoEnvioDto) =>
    apiRequest<UpdateEstadoEnvioResponse>(
      `/envios/${encodeURIComponent(numeroGuia)}/estado`,
      {
        method: 'PATCH',
        body: dto,
      },
    ),
};

export const clientesApi = {
  list: (search?: string) =>
    apiRequest<Cliente[]>('/clientes', {
      query: { search },
    }),

  getByDni: (dniNit: string) =>
    apiRequest<Cliente>(`/clientes/${encodeURIComponent(dniNit)}`),

  create: (dto: CreateClienteDto) =>
    apiRequest<Cliente>('/clientes', {
      method: 'POST',
      body: dto,
    }),

  update: (dniNit: string, dto: UpdateClienteDto) =>
    apiRequest<Cliente>(`/clientes/${encodeURIComponent(dniNit)}`, {
      method: 'PATCH',
      body: dto,
    }),
};

export const sedesApi = {
  listActivas: () => apiRequest<Sede[]>('/sedes/activas'),

  listAll: () => apiRequest<Sede[]>('/sedes'),

  create: (dto: CreateSedeDto) =>
    apiRequest<Sede>('/sedes', {
      method: 'POST',
      body: dto,
    }),

  update: (id: number, dto: UpdateSedeDto) =>
    apiRequest<Sede>(`/sedes/${id}`, {
      method: 'PATCH',
      body: dto,
    }),
};

export const empleadosApi = {
  list: () => apiRequest<Empleado[]>('/empleados'),

  create: (dto: CreateEmpleadoDto) =>
    apiRequest<Empleado>('/empleados', {
      method: 'POST',
      body: dto,
    }),

  update: (dniNit: string, dto: UpdateEmpleadoDto) =>
    apiRequest<Empleado>(`/empleados/${encodeURIComponent(dniNit)}`, {
      method: 'PATCH',
      body: dto,
    }),
};

export const tarifasApi = {
  list: () => apiRequest<ParametroTarifa[]>('/tarifas'),

  create: (dto: CreateTarifaDto) =>
    apiRequest<ParametroTarifa>('/tarifas', {
      method: 'POST',
      body: dto,
    }),

  activar: (id: number) =>
    apiRequest<ParametroTarifa>(`/tarifas/${id}/activar`, {
      method: 'PATCH',
    }),
};
