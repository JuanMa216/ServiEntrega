import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ESTADOS_ENVIO, EstadoEnvio } from './filter-envios.dto';

export class UpdateEstadoEnvioDto {
  @ApiProperty({ enum: ESTADOS_ENVIO, example: 'En tránsito' })
  @IsIn(ESTADOS_ENVIO)
  estado!: EstadoEnvio;

  @ApiPropertyOptional({ example: 'Despachado en ruta nacional hacia sede destino.' })
  @IsOptional()
  @IsString()
  observacion?: string;
}
