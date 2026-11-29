export const APP_ROLES = ['CLIENTE', 'EMPLEADO', 'ADMINISTRADOR'] as const;

export type AppRole = (typeof APP_ROLES)[number];

export interface JwtPayload {
  sub: string;
  correo: string;
  nombres: string;
  apellidos: string;
  rol: AppRole;
  idSede: number | null;
}

export interface AuthenticatedUser {
  dniNit: string;
  correo: string;
  nombres: string;
  apellidos: string;
  rol: AppRole;
  idSede: number | null;
}
