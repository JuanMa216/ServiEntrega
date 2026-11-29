import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { DatabaseService } from '../database/database.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

@Injectable()
export class ClientesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(user: AuthenticatedUser, search?: string) {
    return this.db.withUserContext(user, async (client) => {
      if (search && search.trim().length > 0) {
        const pattern = `%${search.trim()}%`;
        const res = await client.query(
          `SELECT
             p.dni_nit,
             p.nombres,
             p.apellidos,
             p.telefono,
             p.correo,
             p.direccion_residencia,
             c.fecha_registro
           FROM cliente c
           JOIN persona p ON p.dni_nit = c.dni_nit
           WHERE p.dni_nit ILIKE $1
              OR p.nombres ILIKE $1
              OR p.apellidos ILIKE $1
              OR p.correo ILIKE $1
           ORDER BY c.fecha_registro DESC, p.nombres ASC`,
          [pattern],
        );
        return res.rows;
      }

      const res = await client.query(
        `SELECT
           p.dni_nit,
           p.nombres,
           p.apellidos,
           p.telefono,
           p.correo,
           p.direccion_residencia,
           c.fecha_registro
         FROM cliente c
         JOIN persona p ON p.dni_nit = c.dni_nit
         ORDER BY c.fecha_registro DESC, p.nombres ASC`,
      );
      return res.rows;
    });
  }

  async findOne(user: AuthenticatedUser, dniNit: string) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `SELECT
           p.dni_nit,
           p.nombres,
           p.apellidos,
           p.telefono,
           p.correo,
           p.direccion_residencia,
           c.fecha_registro
         FROM cliente c
         JOIN persona p ON p.dni_nit = c.dni_nit
         WHERE c.dni_nit = $1`,
        [dniNit.trim()],
      );

      if (res.rows.length === 0) {
        throw new NotFoundException(`Cliente con DNI/NIT ${dniNit} no encontrado.`);
      }
      return res.rows[0];
    });
  }

  async create(user: AuthenticatedUser, dto: CreateClienteDto) {
    return this.db.withUserContext(user, async (client) => {
      const spRes = await client.query<{ dni_nit: string }>(
        'SELECT sp_registrar_cliente($1, $2, $3, $4, $5, $6) AS dni_nit',
        [
          dto.dni_nit.trim(),
          dto.nombres.trim(),
          dto.apellidos.trim(),
          dto.telefono.trim(),
          dto.correo.trim(),
          dto.direccion_residencia.trim(),
        ],
      );

      const createdDni = spRes.rows[0].dni_nit;
      const res = await client.query(
        `SELECT
           p.dni_nit,
           p.nombres,
           p.apellidos,
           p.telefono,
           p.correo,
           p.direccion_residencia,
           c.fecha_registro
         FROM cliente c
         JOIN persona p ON p.dni_nit = c.dni_nit
         WHERE c.dni_nit = $1`,
        [createdDni],
      );
      return res.rows[0];
    });
  }

  async update(
    user: AuthenticatedUser,
    dniNit: string,
    dto: UpdateClienteDto,
  ) {
    const cleanDni = dniNit.trim();
    const sets: string[] = [];
    const params: unknown[] = [];

    const fields: Array<[keyof UpdateClienteDto, string]> = [
      ['nombres', 'nombres'],
      ['apellidos', 'apellidos'],
      ['telefono', 'telefono'],
      ['correo', 'correo'],
      ['direccion_residencia', 'direccion_residencia'],
    ];

    for (const [dtoKey, column] of fields) {
      const value = dto[dtoKey];
      if (value !== undefined) {
        params.push(value.trim());
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      throw new BadRequestException(
        'Debe proporcionar al menos un campo para actualizar el cliente.',
      );
    }

    return this.db.withUserContext(user, async (client) => {
      const exists = await client.query(
        'SELECT 1 FROM cliente WHERE dni_nit = $1',
        [cleanDni],
      );
      if (exists.rows.length === 0) {
        throw new NotFoundException(`Cliente con DNI/NIT ${dniNit} no encontrado.`);
      }

      params.push(cleanDni);
      await client.query(
        `UPDATE persona SET ${sets.join(', ')} WHERE dni_nit = $${params.length}`,
        params,
      );

      const res = await client.query(
        `SELECT
           p.dni_nit,
           p.nombres,
           p.apellidos,
           p.telefono,
           p.correo,
           p.direccion_residencia,
           c.fecha_registro
         FROM cliente c
         JOIN persona p ON p.dni_nit = c.dni_nit
         WHERE c.dni_nit = $1`,
        [cleanDni],
      );
      return res.rows[0];
    });
  }
}
