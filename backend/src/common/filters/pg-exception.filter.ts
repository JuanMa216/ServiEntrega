import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

interface PgDatabaseError {
  code?: string;
  message?: string;
  constraint?: string;
  detail?: string;
}

const PG_ERROR_HTTP_MAP: Record<
  string,
  { status: number; error: string; defaultMessage: string }
> = {
  P0001: {
    status: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    defaultMessage: 'Regla de negocio incumplida en base de datos.',
  },
  '23505': {
    status: HttpStatus.CONFLICT,
    error: 'Conflict',
    defaultMessage: 'Ya existe un registro con el identificador o valor único indicado.',
  },
  '23503': {
    status: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    defaultMessage: 'Referencia inválida: el registro relacionado no existe o está en uso.',
  },
  '23514': {
    status: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    defaultMessage: 'Los datos incumplen una restricción de validación.',
  },
  '42501': {
    status: HttpStatus.FORBIDDEN,
    error: 'Forbidden',
    defaultMessage: 'Permisos insuficientes para ejecutar esta operación en base de datos.',
  },
  '22P02': {
    status: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    defaultMessage: 'Formato de dato inválido.',
  },
};

function isPgError(err: unknown): err is PgDatabaseError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as PgDatabaseError).code === 'string'
  );
}

@Catch()
export class PgExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const timestamp = new Date().toISOString();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        response.status(status).json({
          ...exceptionResponse,
          timestamp,
          path: request.url,
        });
        return;
      }

      response.status(status).json({
        statusCode: status,
        message: exceptionResponse,
        timestamp,
        path: request.url,
      });
      return;
    }

    if (isPgError(exception) && exception.code && exception.code in PG_ERROR_HTTP_MAP) {
      const mapping = PG_ERROR_HTTP_MAP[exception.code];
      const message = this.resolvePgMessage(exception, mapping.defaultMessage);

      response.status(mapping.status).json({
        statusCode: mapping.status,
        error: mapping.error,
        message,
        timestamp,
        path: request.url,
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Error interno del servidor.',
      timestamp,
      path: request.url,
    });
  }

  private resolvePgMessage(err: PgDatabaseError, fallback: string): string {
    if (err.code === 'P0001' && err.message) {
      return err.message;
    }

    if (err.code === '23505') {
      if (err.constraint === 'persona_correo_key') {
        return 'Ya existe una persona registrada con ese correo electrónico.';
      }
      if (err.constraint === 'persona_pkey' || err.constraint === 'empleado_pkey' || err.constraint === 'cuenta_usuario_pkey') {
        return 'Ya existe un registro con ese DNI/NIT.';
      }
      if (err.constraint === 'uq_parametro_tarifa_vigente') {
        return 'Ya existe una tarifa vigente activa.';
      }
      if (err.message && !err.message.includes('duplicate key value')) {
        return err.message;
      }
    }

    return fallback;
  }
}
