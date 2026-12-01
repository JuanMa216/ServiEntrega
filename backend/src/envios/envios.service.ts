import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppRole, AuthenticatedUser } from '../common/types/auth-user.type';
import { DatabaseService } from '../database/database.service';
import { CotizarEnvioDto } from './dto/cotizar-envio.dto';
import { CreateEnvioDto } from './dto/create-envio.dto';
import { FilterEnviosDto } from './dto/filter-envios.dto';
import { UpdateEstadoEnvioDto } from './dto/update-estado-envio.dto';

const VIEW_BY_ROLE: Record<AppRole, string> = {
  CLIENTE: 'v_tracking_envio',
  EMPLEADO: 'v_envios_operacion',
  ADMINISTRADOR: 'v_auditoria_envios',
};

@Injectable()
export class EnviosService {
  constructor(private readonly db: DatabaseService) {}

  async cotizar(user: AuthenticatedUser, dto: CotizarEnvioDto) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        'SELECT * FROM fn_cotizar_flete($1, $2, $3, $4, $5)',
        [
          dto.peso_kg,
          dto.largo_cm,
          dto.ancho_cm,
          dto.alto_cm,
          dto.valor_declarado,
        ],
      );
      return res.rows[0];
    });
  }

  async findAll(user: AuthenticatedUser, filters: FilterEnviosDto) {
    const viewName = VIEW_BY_ROLE[user.rol];
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.estado) {
      params.push(filters.estado);
      conditions.push(`estado_actual = $${params.length}`);
    }

    if (filters.search && filters.search.trim().length > 0) {
      params.push(`%${filters.search.trim()}%`);
      const idx = params.length;

      if (user.rol === 'ADMINISTRADOR') {
        conditions.push(
          `(numero_guia ILIKE $${idx}
            OR sede_origen ILIKE $${idx}
            OR sede_actual ILIKE $${idx}
            OR COALESCE(sede_destino, '') ILIKE $${idx}
            OR empleado_admision_nombre ILIKE $${idx}
            OR empleado_actualizacion_nombre ILIKE $${idx})`,
        );
      } else {
        conditions.push(
          `(numero_guia ILIKE $${idx}
            OR remitente_nombre ILIKE $${idx}
            OR destinatario_nombre ILIKE $${idx}
            OR dni_remitente ILIKE $${idx}
            OR dni_destinatario ILIKE $${idx}
            OR ciudad_destino ILIKE $${idx})`,
        );
      }
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM ${viewName} ${whereClause} ORDER BY fecha_admision ASC`;

    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(sql, params);
      return res.rows;
    });
  }

  async findOne(user: AuthenticatedUser, numeroGuia: string) {
    const viewName = VIEW_BY_ROLE[user.rol];
    const sql = `SELECT * FROM ${viewName} WHERE numero_guia = $1`;

    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(sql, [numeroGuia.trim()]);
      if (res.rows.length === 0) {
        throw new NotFoundException(
          `No se encontró la guía ${numeroGuia} o no tiene permisos para consultarla.`,
        );
      }
      return res.rows[0];
    });
  }

  async create(user: AuthenticatedUser, dto: CreateEnvioDto) {
    if (dto.dni_remitente.trim() === dto.dni_destinatario.trim()) {
      throw new BadRequestException(
        'El remitente y el destinatario deben tener un DNI/NIT distinto.',
      );
    }

    let idEmpleadoAdmision: string;
    let idSedeOrigen: number;

    if (user.rol === 'EMPLEADO') {
      if (user.idSede == null) {
        throw new ForbiddenException(
          'El empleado autenticado no tiene una sede asignada.',
        );
      }
      idEmpleadoAdmision = user.dniNit;
      idSedeOrigen = user.idSede;
    } else {
      idEmpleadoAdmision = dto.id_empleado_admision?.trim() || user.dniNit;
      const resolvedSede = dto.id_sede_origen ?? user.idSede;
      if (resolvedSede == null) {
        throw new BadRequestException(
          'Debe indicar id_sede_origen para admitir el envío.',
        );
      }
      idSedeOrigen = resolvedSede;
    }

    const idSedeDestino =
      dto.modalidad_entrega === 'SUCURSAL' ? (dto.id_sede_destino ?? null) : null;

    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `INSERT INTO envio (
           dni_remitente,
           dni_destinatario,
           id_empleado_admision,
           id_sede_origen,
           modalidad_entrega,
           id_sede_destino,
           direccion_destino,
           ciudad_destino,
           peso_kg,
           largo_cm,
           ancho_cm,
           alto_cm,
           valor_declarado,
           observacion_estado
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING
           numero_guia,
           costo_total,
           estado_actual,
           fecha_admision,
           direccion_destino,
           ciudad_destino,
           id_sede_origen,
           id_sede_actual`,
        [
          dto.dni_remitente.trim(),
          dto.dni_destinatario.trim(),
          idEmpleadoAdmision,
          idSedeOrigen,
          dto.modalidad_entrega,
          idSedeDestino,
          dto.direccion_destino?.trim() ?? '',
          dto.ciudad_destino?.trim() ?? '',
          dto.peso_kg,
          dto.largo_cm,
          dto.ancho_cm,
          dto.alto_cm,
          dto.valor_declarado,
          dto.observacion_estado?.trim() ?? null,
        ],
      );
      return res.rows[0];
    });
  }

  async updateEstado(
    user: AuthenticatedUser,
    numeroGuia: string,
    dto: UpdateEstadoEnvioDto,
  ) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        'SELECT * FROM sp_actualizar_estado_envio($1, $2, $3, $4)',
        [
          numeroGuia.trim(),
          dto.estado,
          user.dniNit,
          dto.observacion?.trim() ?? null,
        ],
      );
      return res.rows[0];
    });
  }
}
