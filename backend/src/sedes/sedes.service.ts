import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { DatabaseService } from '../database/database.service';
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';

@Injectable()
export class SedesService {
  constructor(private readonly db: DatabaseService) {}

  async findActivas(user: AuthenticatedUser) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `SELECT
           id_sede,
           nombre_comercial,
           direccion,
           ciudad,
           departamento,
           telefono_contacto,
           horario_atencion,
           activa
         FROM sede
         WHERE activa = TRUE
         ORDER BY id_sede ASC`,
      );
      return res.rows;
    });
  }

  async findAll(user: AuthenticatedUser) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `SELECT
           id_sede,
           nombre_comercial,
           direccion,
           ciudad,
           departamento,
           telefono_contacto,
           horario_atencion,
           activa
         FROM sede
         ORDER BY id_sede ASC`,
      );
      return res.rows;
    });
  }

  async create(user: AuthenticatedUser, dto: CreateSedeDto) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `INSERT INTO sede (
           nombre_comercial,
           direccion,
           ciudad,
           departamento,
           telefono_contacto,
           horario_atencion,
           activa
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING
           id_sede,
           nombre_comercial,
           direccion,
           ciudad,
           departamento,
           telefono_contacto,
           horario_atencion,
           activa`,
        [
          dto.nombre_comercial.trim(),
          dto.direccion.trim(),
          dto.ciudad.trim(),
          dto.departamento.trim(),
          dto.telefono_contacto.trim(),
          dto.horario_atencion.trim(),
          dto.activa ?? true,
        ],
      );
      return res.rows[0];
    });
  }

  async update(user: AuthenticatedUser, id: number, dto: UpdateSedeDto) {
    const sets: string[] = [];
    const params: unknown[] = [];

    const stringFields: Array<[keyof UpdateSedeDto, string]> = [
      ['nombre_comercial', 'nombre_comercial'],
      ['direccion', 'direccion'],
      ['ciudad', 'ciudad'],
      ['departamento', 'departamento'],
      ['telefono_contacto', 'telefono_contacto'],
      ['horario_atencion', 'horario_atencion'],
    ];

    for (const [key, col] of stringFields) {
      const val = dto[key];
      if (typeof val === 'string') {
        params.push(val.trim());
        sets.push(`${col} = $${params.length}`);
      }
    }

    if (dto.activa !== undefined) {
      params.push(dto.activa);
      sets.push(`activa = $${params.length}`);
    }

    if (sets.length === 0) {
      throw new BadRequestException(
        'Debe proporcionar al menos un campo para actualizar la sede.',
      );
    }

    params.push(id);

    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `UPDATE sede
         SET ${sets.join(', ')}
         WHERE id_sede = $${params.length}
         RETURNING
           id_sede,
           nombre_comercial,
           direccion,
           ciudad,
           departamento,
           telefono_contacto,
           horario_atencion,
           activa`,
        params,
      );

      if (res.rows.length === 0) {
        throw new NotFoundException(`Sede con id ${id} no encontrada.`);
      }
      return res.rows[0];
    });
  }
}
