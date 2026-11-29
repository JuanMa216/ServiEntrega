import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import {
  AppRole,
  AuthenticatedUser,
  JwtPayload,
} from '../common/types/auth-user.type';
import { DatabaseService } from '../database/database.service';
import { LoginDto } from './dto/login.dto';
import { RegisterClienteDto } from './dto/register-cliente.dto';

interface AuthUserRow {
  dni_nit: string;
  correo: string;
  nombres: string;
  apellidos: string;
  rol: AppRole;
  password_hash: string;
  activo: boolean;
  id_sede: number | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const result = await this.db.querySystem<AuthUserRow>(
      'SELECT * FROM fn_autenticar_usuario($1)',
      [dto.identificador.trim()],
    );

    const account = result.rows[0];
    if (!account) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    if (account.activo !== true) {
      throw new UnauthorizedException(
        'La cuenta de usuario se encuentra inactiva.',
      );
    }

    const passwordValid = await bcrypt.compare(
      dto.password,
      account.password_hash,
    );
    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    await this.db.querySystem('SELECT sp_registrar_ultimo_acceso($1)', [
      account.dni_nit,
    ]);

    const payload: JwtPayload = {
      sub: account.dni_nit,
      correo: account.correo,
      nombres: account.nombres,
      apellidos: account.apellidos,
      rol: account.rol,
      idSede: account.id_sede ?? null,
    };

    const access_token = await this.jwtService.signAsync(payload);

    return {
      access_token,
      user: {
        dni_nit: account.dni_nit,
        correo: account.correo,
        nombres: account.nombres,
        apellidos: account.apellidos,
        rol: account.rol,
        id_sede: account.id_sede ?? null,
      },
    };
  }

  async register(dto: RegisterClienteDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.db.querySystem<{ dni_nit: string }>(
      'SELECT sp_autoregistro_cliente($1, $2, $3, $4, $5, $6, $7) AS dni_nit',
      [
        dto.dni_nit.trim(),
        dto.nombres.trim(),
        dto.apellidos.trim(),
        dto.telefono.trim(),
        dto.correo.trim(),
        dto.direccion_residencia.trim(),
        passwordHash,
      ],
    );

    return {
      message: 'Cliente registrado exitosamente.',
      dni_nit: result.rows[0].dni_nit,
    };
  }

  async getMe(user: AuthenticatedUser) {
    return this.db.withUserContext(user, async (client) => {
      if (user.rol === 'CLIENTE') {
        const res = await client.query(
          `SELECT
             p.dni_nit,
             p.nombres,
             p.apellidos,
             p.telefono,
             p.correo,
             p.direccion_residencia,
             c.fecha_registro
           FROM persona p
           LEFT JOIN cliente c ON c.dni_nit = p.dni_nit
           WHERE p.dni_nit = $1`,
          [user.dniNit],
        );

        const row = res.rows[0];
        if (!row) {
          throw new NotFoundException('Perfil de usuario no encontrado.');
        }

        return {
          ...row,
          rol: user.rol,
          id_sede: null,
        };
      }

      const res = await client.query(
        `SELECT
           p.dni_nit,
           p.nombres,
           p.apellidos,
           p.telefono,
           p.correo,
           p.direccion_residencia,
           e.cargo_operativo,
           e.id_sede,
           e.estado_laboral,
           s.nombre_comercial AS sede_nombre,
           s.ciudad AS sede_ciudad
         FROM persona p
         LEFT JOIN empleado e ON e.dni_nit = p.dni_nit
         LEFT JOIN sede s ON s.id_sede = e.id_sede
         WHERE p.dni_nit = $1`,
        [user.dniNit],
      );

      const row = res.rows[0];
      if (!row) {
        throw new NotFoundException('Perfil de usuario no encontrado.');
      }

      return {
        ...row,
        rol: user.rol,
      };
    });
  }
}
