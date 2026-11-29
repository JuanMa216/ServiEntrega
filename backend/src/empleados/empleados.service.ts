import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { DatabaseService } from '../database/database.service';
import { CreateEmpleadoDto } from './dto/create-empleado.dto';
import { UpdateEmpleadoDto } from './dto/update-empleado.dto';

const SELECT_EMPLEADO_SQL = `
  SELECT
    e.dni_nit,
    p.nombres,
    p.apellidos,
    p.telefono,
    p.correo,
    p.direccion_residencia,
    e.cargo_operativo,
    e.id_sede,
    s.nombre_comercial AS sede_nombre,
    s.ciudad AS sede_ciudad,
    e.estado_laboral,
    cu.rol,
    cu.activo,
    cu.ultimo_acceso
  FROM empleado e
  JOIN persona p ON p.dni_nit = e.dni_nit
  JOIN sede s ON s.id_sede = e.id_sede
  LEFT JOIN cuenta_usuario cu ON cu.dni_nit = e.dni_nit
`;

@Injectable()
export class EmpleadosService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(user: AuthenticatedUser) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `${SELECT_EMPLEADO_SQL} ORDER BY e.id_sede ASC, p.nombres ASC`,
      );
      return res.rows;
    });
  }

  async create(user: AuthenticatedUser, dto: CreateEmpleadoDto) {
    const cleanDni = dto.dni_nit.trim();
    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.db.withUserContext(user, async (client) => {
      await client.query(
        `INSERT INTO persona (
           dni_nit, nombres, apellidos, telefono, correo, direccion_residencia
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (dni_nit) DO NOTHING`,
        [
          cleanDni,
          dto.nombres.trim(),
          dto.apellidos.trim(),
          dto.telefono.trim(),
          dto.correo.trim(),
          dto.direccion_residencia.trim(),
        ],
      );

      await client.query(
        `INSERT INTO empleado (dni_nit, cargo_operativo, id_sede, estado_laboral)
         VALUES ($1, $2, $3, $4)`,
        [
          cleanDni,
          dto.cargo_operativo.trim(),
          dto.id_sede,
          dto.estado_laboral ?? 'ACTIVO',
        ],
      );

      await client.query(
        `INSERT INTO cuenta_usuario (dni_nit, password_hash, rol, activo)
         VALUES ($1, $2, $3, $4)`,
        [cleanDni, passwordHash, dto.rol ?? 'EMPLEADO', dto.activo ?? true],
      );

      const res = await client.query(
        `${SELECT_EMPLEADO_SQL} WHERE e.dni_nit = $1`,
        [cleanDni],
      );
      return res.rows[0];
    });
  }

  async update(
    user: AuthenticatedUser,
    dniNit: string,
    dto: UpdateEmpleadoDto,
  ) {
    const cleanDni = dniNit.trim();

    const personaSets: string[] = [];
    const personaParams: unknown[] = [];
    const personaFields: Array<[keyof UpdateEmpleadoDto, string]> = [
      ['nombres', 'nombres'],
      ['apellidos', 'apellidos'],
      ['telefono', 'telefono'],
      ['correo', 'correo'],
      ['direccion_residencia', 'direccion_residencia'],
    ];

    for (const [key, col] of personaFields) {
      const val = dto[key];
      if (typeof val === 'string') {
        personaParams.push(val.trim());
        personaSets.push(`${col} = $${personaParams.length}`);
      }
    }

    const empSets: string[] = [];
    const empParams: unknown[] = [];
    if (dto.cargo_operativo !== undefined) {
      empParams.push(dto.cargo_operativo.trim());
      empSets.push(`cargo_operativo = $${empParams.length}`);
    }
    if (dto.id_sede !== undefined) {
      empParams.push(dto.id_sede);
      empSets.push(`id_sede = $${empParams.length}`);
    }
    if (dto.estado_laboral !== undefined) {
      empParams.push(dto.estado_laboral);
      empSets.push(`estado_laboral = $${empParams.length}`);
    }

    const cuentaSets: string[] = [];
    const cuentaParams: unknown[] = [];
    if (dto.rol !== undefined) {
      cuentaParams.push(dto.rol);
      cuentaSets.push(`rol = $${cuentaParams.length}`);
    }
    if (dto.activo !== undefined) {
      cuentaParams.push(dto.activo);
      cuentaSets.push(`activo = $${cuentaParams.length}`);
    }
    if (dto.password !== undefined) {
      const passwordHash = await bcrypt.hash(dto.password, 10);
      cuentaParams.push(passwordHash);
      cuentaSets.push(`password_hash = $${cuentaParams.length}`);
    }

    if (
      personaSets.length === 0 &&
      empSets.length === 0 &&
      cuentaSets.length === 0
    ) {
      throw new BadRequestException(
        'Debe proporcionar al menos un campo para actualizar el empleado.',
      );
    }

    return this.db.withUserContext(user, async (client) => {
      const exists = await client.query(
        'SELECT 1 FROM empleado WHERE dni_nit = $1',
        [cleanDni],
      );
      if (exists.rows.length === 0) {
        throw new NotFoundException(
          `Empleado con DNI/NIT ${dniNit} no encontrado.`,
        );
      }

      if (personaSets.length > 0) {
        personaParams.push(cleanDni);
        await client.query(
          `UPDATE persona SET ${personaSets.join(', ')} WHERE dni_nit = $${personaParams.length}`,
          personaParams,
        );
      }

      if (empSets.length > 0) {
        empParams.push(cleanDni);
        await client.query(
          `UPDATE empleado SET ${empSets.join(', ')} WHERE dni_nit = $${empParams.length}`,
          empParams,
        );
      }

      if (cuentaSets.length > 0) {
        cuentaParams.push(cleanDni);
        await client.query(
          `UPDATE cuenta_usuario SET ${cuentaSets.join(', ')} WHERE dni_nit = $${cuentaParams.length}`,
          cuentaParams,
        );
      }

      const res = await client.query(
        `${SELECT_EMPLEADO_SQL} WHERE e.dni_nit = $1`,
        [cleanDni],
      );
      return res.rows[0];
    });
  }
}
