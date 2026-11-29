import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const ESTADOS_ENVIO = [
  'Admitido',
  'En tránsito',
  'En reparto',
  'Entregado',
] as const;

export type EstadoEnvio = (typeof ESTADOS_ENVIO)[number];

export class FilterEnviosDto {
  @ApiPropertyOptional({ enum: ESTADOS_ENVIO })
  @IsOptional()
  @IsIn(ESTADOS_ENVIO)
  estado?: EstadoEnvio;

  @ApiPropertyOptional({
    description: 'Texto de búsqueda por número de guía, destinatario, remitente o ciudad',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
