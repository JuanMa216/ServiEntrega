import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateTarifaDto {
  @ApiProperty({ example: 'Tarifa Nacional 2026 Q4', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  nombre_tarifa!: string;

  @ApiProperty({ example: 9000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tarifa_base!: number;

  @ApiProperty({ example: 3000 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  valor_por_kg!: number;

  @ApiPropertyOptional({ example: 5000, default: 5000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  divisor_volumetrico?: number;

  @ApiPropertyOptional({ example: 0.015, default: 0.015 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1)
  porcentaje_seguro?: number;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Si es true (por defecto), desactiva la tarifa vigente anterior y activa esta.',
  })
  @IsOptional()
  @IsBoolean()
  activar?: boolean;
}
