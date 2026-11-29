import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const createContext = (rol?: string): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user: rol ? { dniNit: '1', rol } : undefined }),
      }),
    }) as unknown as ExecutionContext;

  it('debe permitir acceso cuando no hay roles requeridos', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext('CLIENTE'))).toBe(true);
  });

  it('debe permitir acceso cuando el rol del usuario está autorizado', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['EMPLEADO', 'ADMINISTRADOR']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext('EMPLEADO'))).toBe(true);
  });

  it('debe lanzar ForbiddenException cuando el rol no está autorizado', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['ADMINISTRADOR']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext('CLIENTE'))).toThrow(
      ForbiddenException,
    );
  });
});
