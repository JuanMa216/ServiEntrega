import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsPositive, Min } from 'class-validator';

export class CotizarEnvioDto {
  @ApiProperty({ example: 2.5, description: 'Peso real en kilogramos (> 0)' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  peso_kg!: number;

  @ApiProperty({ example: 30, description: 'Largo en centímetros (> 0)' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  largo_cm!: number;

  @ApiProperty({ example: 20, description: 'Ancho en centímetros (> 0)' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  ancho_cm!: number;

  @ApiProperty({ example: 15, description: 'Alto en centímetros (> 0)' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  alto_cm!: number;

  @ApiProperty({ example: 150000, description: 'Valor declarado (>= 0)' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor_declarado!: number;
}
