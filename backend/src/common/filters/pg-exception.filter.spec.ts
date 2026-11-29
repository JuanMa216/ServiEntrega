import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { PgExceptionFilter } from './pg-exception.filter';

describe('PgExceptionFilter', () => {
  const filter = new PgExceptionFilter();

  function createHost() {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ url: '/api/test' }),
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json };
  }

  it.each([
    ['P0001', 'Transición inválida', 400],
    ['23505', 'duplicate key value', 409],
    ['23503', 'foreign key violation', 400],
    ['23514', 'check constraint violation', 400],
    ['42501', 'permission denied', 403],
    ['22P02', 'invalid input syntax', 400],
  ])('debe mapear código PostgreSQL %s a HTTP %s', (code, message, expectedStatus) => {
    const { host, status, json } = createHost();
    filter.catch({ code, message }, host);

    expect(status).toHaveBeenCalledWith(expectedStatus);
    const body = json.mock.calls[0][0];
    expect(body.statusCode).toBe(expectedStatus);
    expect(body.stack).toBeUndefined();
  });

  it('debe preservar HttpException sin alterar su status', () => {
    const { host, status, json } = createHost();
    filter.catch(new HttpException('No autorizado', HttpStatus.UNAUTHORIZED), host);

    expect(status).toHaveBeenCalledWith(401);
    expect(json.mock.calls[0][0].message).toBe('No autorizado');
  });

  it('debe ocultar detalles internos en errores desconocidos (500)', () => {
    const { host, status, json } = createHost();
    filter.catch(new Error('SQL secret stack trace'), host);

    expect(status).toHaveBeenCalledWith(500);
    const body = json.mock.calls[0][0];
    expect(body.message).toBe('Error interno del servidor.');
    expect(JSON.stringify(body)).not.toContain('SQL secret');
  });
});
