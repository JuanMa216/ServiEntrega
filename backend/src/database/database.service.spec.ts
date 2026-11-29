import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from './database.service';

const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

const mockPool = {
  connect: jest.fn().mockResolvedValue(mockClient),
  query: jest.fn(),
  end: jest.fn(),
};

jest.mock('pg', () => ({
  Pool: jest.fn(() => mockPool),
}));

describe('DatabaseService', () => {
  let service: DatabaseService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPool.connect.mockResolvedValue(mockClient);
    mockClient.query.mockResolvedValue({ rows: [] });

    const configService = {
      getOrThrow: jest.fn().mockReturnValue('postgresql://test:test@localhost:5432/test'),
    } as unknown as ConfigService;

    service = new DatabaseService(configService);
  });

  it('debe ejecutar querySystem con parámetros en el pool', async () => {
    mockPool.query.mockResolvedValue({ rows: [{ ok: true }] });
    const res = await service.querySystem('SELECT $1::text AS ok', ['hola']);
    expect(mockPool.query).toHaveBeenCalledWith('SELECT $1::text AS ok', ['hola']);
    expect(res.rows[0].ok).toBe(true);
  });

  it('debe configurar rol y variables RLS en transacción y hacer COMMIT', async () => {
    const result = await service.withUserContext(
      { dniNit: '1000000002', rol: 'EMPLEADO', idSede: 1 },
      async (client) => {
        await client.query('SELECT 1');
        return 'ok';
      },
    );

    expect(result).toBe('ok');
    expect(mockClient.query).toHaveBeenNthCalledWith(1, 'BEGIN');
    expect(mockClient.query).toHaveBeenNthCalledWith(2, 'SET LOCAL ROLE rol_empleado');
    expect(mockClient.query).toHaveBeenNthCalledWith(
      3,
      "SELECT set_config('app.current_dni', $1, true)",
      ['1000000002'],
    );
    expect(mockClient.query).toHaveBeenNthCalledWith(
      4,
      "SELECT set_config('app.current_sede', $1, true)",
      ['1'],
    );
    expect(mockClient.query).toHaveBeenNthCalledWith(5, 'SELECT 1');
    expect(mockClient.query).toHaveBeenNthCalledWith(6, 'COMMIT');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('debe hacer ROLLBACK y liberar cliente cuando ocurre un error', async () => {
    await expect(
      service.withUserContext(
        { dniNit: '2000000001', rol: 'CLIENTE', idSede: null },
        async () => {
          throw new Error('fallo simulado');
        },
      ),
    ).rejects.toThrow('fallo simulado');

    expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
    expect(mockClient.query).toHaveBeenCalledWith('SET LOCAL ROLE rol_cliente');
    expect(mockClient.query).toHaveBeenCalledWith(
      "SELECT set_config('app.current_sede', $1, true)",
      [''],
    );
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('debe rechazar roles fuera de whitelist sin abrir conexión', async () => {
    await expect(
      service.withUserContext(
        { dniNit: '1', rol: 'SUPERUSER' as any, idSede: null },
        async () => 'never',
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(mockPool.connect).not.toHaveBeenCalled();
  });
});
