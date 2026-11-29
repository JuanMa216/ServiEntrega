import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { DatabaseService } from '../database/database.service';
import { CreateTarifaDto } from './dto/create-tarifa.dto';

@Injectable()
export class TarifasService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(user: AuthenticatedUser) {
    return this.db.withUserContext(user, async (client) => {
      const res = await client.query(
        `SELECT
           id_tarifa,
           nombre_tarifa,
           tarifa_base,
           valor_por_kg,
           divisor_volumetrico,
           porcentaje_seguro,
           vigente,
           fecha_actualizacion
         FROM parametro_tarifa
         ORDER BY vigente DESC, fecha_actualizacion DESC, id_tarifa DESC`,
      );
      return res.rows;
    });
  }

  async create(user: AuthenticatedUser, dto: CreateTarifaDto) {
    const activar = dto.activar !== false;

    return this.db.withUserContext(user, async (client) => {
      if (activar) {
        await client.query(
          `UPDATE parametro_tarifa
           SET vigente = FALSE, fecha_actualizacion = CURRENT_TIMESTAMP
           WHERE vigente = TRUE`,
        );
      }

      const res = await client.query(
        `INSERT INTO parametro_tarifa (
           nombre_tarifa,
           tarifa_base,
           valor_por_kg,
           divisor_volumetrico,
           porcentaje_seguro,
           vigente
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING
           id_tarifa,
           nombre_tarifa,
           tarifa_base,
           valor_por_kg,
           divisor_volumetrico,
           porcentaje_seguro,
           vigente,
           fecha_actualizacion`,
        [
          dto.nombre_tarifa.trim(),
          dto.tarifa_base,
          dto.valor_por_kg,
          dto.divisor_volumetrico ?? 5000,
          dto.porcentaje_seguro ?? 0.015,
          activar,
        ],
      );
      return res.rows[0];
    });
  }

  async activar(user: AuthenticatedUser, id: number) {
    return this.db.withUserContext(user, async (client) => {
      const exists = await client.query(
        'SELECT id_tarifa FROM parametro_tarifa WHERE id_tarifa = $1',
        [id],
      );
      if (exists.rows.length === 0) {
        throw new NotFoundException(`Tarifa con id ${id} no encontrada.`);
      }

      await client.query(
        `UPDATE parametro_tarifa
         SET vigente = FALSE, fecha_actualizacion = CURRENT_TIMESTAMP
         WHERE vigente = TRUE`,
      );

      const res = await client.query(
        `UPDATE parametro_tarifa
         SET vigente = TRUE, fecha_actualizacion = CURRENT_TIMESTAMP
         WHERE id_tarifa = $1
         RETURNING
           id_tarifa,
           nombre_tarifa,
           tarifa_base,
           valor_por_kg,
           divisor_volumetrico,
           porcentaje_seguro,
           vigente,
           fecha_actualizacion`,
        [id],
      );
      return res.rows[0];
    });
  }
}
