import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let db: { querySystem: jest.Mock; withUserContext: jest.Mock };
  let jwtService: { signAsync: jest.Mock };

  beforeEach(() => {
    db = {
      querySystem: jest.fn(),
      withUserContext: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('jwt.token.mock'),
    };
    service = new AuthService(
      db as unknown as DatabaseService,
      jwtService as unknown as JwtService,
    );
  });

  it('debe autenticar usuario activo y emitir JWT con payload esperado', async () => {
    const hash = await bcrypt.hash('ClaveDemo2026*', 6);
    db.querySystem
      .mockResolvedValueOnce({
        rows: [
          {
            dni_nit: '1000000002',
            correo: 'carlos@servientrega.local',
            nombres: 'Carlos',
            apellidos: 'Gómez',
            rol: 'EMPLEADO',
            password_hash: hash,
            activo: true,
            id_sede: 1,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] });

    const res = await service.login({
      identificador: '1000000002',
      password: 'ClaveDemo2026*',
    });

    expect(res.access_token).toBe('jwt.token.mock');
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: '1000000002',
      correo: 'carlos@servientrega.local',
      nombres: 'Carlos',
      apellidos: 'Gómez',
      rol: 'EMPLEADO',
      idSede: 1,
    });
    expect(db.querySystem).toHaveBeenNthCalledWith(
      2,
      'SELECT sp_registrar_ultimo_acceso($1)',
      ['1000000002'],
    );
  });

  it('debe rechazar login de usuario inactivo', async () => {
    const hash = await bcrypt.hash('ClaveDemo2026*', 6);
    db.querySystem.mockResolvedValueOnce({
      rows: [
        {
          dni_nit: '2000000001',
          correo: 'mateo@correo.com',
          nombres: 'Mateo',
          apellidos: 'Vargas',
          rol: 'CLIENTE',
          password_hash: hash,
          activo: false,
          id_sede: null,
        },
      ],
    });

    await expect(
      service.login({ identificador: '2000000001', password: 'ClaveDemo2026*' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe rechazar contraseña incorrecta', async () => {
    const hash = await bcrypt.hash('ClaveDemo2026*', 6);
    db.querySystem.mockResolvedValueOnce({
      rows: [
        {
          dni_nit: '2000000001',
          correo: 'mateo@correo.com',
          nombres: 'Mateo',
          apellidos: 'Vargas',
          rol: 'CLIENTE',
          password_hash: hash,
          activo: true,
          id_sede: null,
        },
      ],
    });

    await expect(
      service.login({ identificador: '2000000001', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
