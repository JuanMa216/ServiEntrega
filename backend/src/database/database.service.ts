import {
  ForbiddenException,
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { AppRole } from '../common/types/auth-user.type';

export interface DbUserContext {
  dniNit: string;
  rol: AppRole;
  idSede?: number | null;
}

const ROLE_STATEMENT_WHITELIST: Record<AppRole, string> = {
  CLIENTE: 'SET LOCAL ROLE rol_cliente',
  EMPLEADO: 'SET LOCAL ROLE rol_empleado',
  ADMINISTRADOR: 'SET LOCAL ROLE rol_administrador',
};

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor(private readonly configService: ConfigService) {
    const connectionString = this.configService.getOrThrow<string>('DATABASE_URL');
    this.pool = new Pool({ connectionString });
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  /**
   * Ejecuta consultas de sistema sin contexto RLS de usuario
   * (exclusivamente para funciones SECURITY DEFINER de login y autoregistro).
   */
  async querySystem<T extends QueryResultRow = QueryResultRow>(
    sql: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(sql, params);
  }

  /**
   * Ejecuta trabajo transaccional asumiendo el rol RBAC del usuario autenticado
   * e inyectando las variables locales de sesión para Row-Level Security (RLS).
   */
  async withUserContext<T>(
    user: DbUserContext,
    work: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const roleStatement = ROLE_STATEMENT_WHITELIST[user.rol];
    if (!roleStatement) {
      throw new ForbiddenException('Rol de usuario no autorizado.');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(roleStatement);
      await client.query("SELECT set_config('app.current_dni', $1, true)", [
        user.dniNit,
      ]);
      await client.query("SELECT set_config('app.current_sede', $1, true)", [
        user.idSede != null ? String(user.idSede) : '',
      ]);

      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignorar errores secundarios de rollback para preservar el error original
      }
      throw error;
    } finally {
      client.release();
    }
  }
}
