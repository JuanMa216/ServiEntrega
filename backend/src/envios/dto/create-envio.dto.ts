import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export const MODALIDADES_ENTREGA = ['DOMICILIO', 'SUCURSAL'] as const;
export type ModalidadEntrega = (typeof MODALIDADES_ENTREGA)[number];

export class CreateEnvioDto {
  @ApiProperty({ example: '2000000001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  dni_remitente!: string;

  @ApiProperty({ example: '2000000002' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  dni_destinatario!: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Ignorado para EMPLEADO (se fuerza su sede asignada). Opcional para ADMINISTRADOR.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  id_sede_origen?: number;

  @ApiPropertyOptional({
    example: '1000000002',
    description: 'Ignorado para EMPLEADO (se fuerza su propio DNI). Opcional para ADMINISTRADOR.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  id_empleado_admision?: string;

  @ApiProperty({ enum: MODALIDADES_ENTREGA, example: 'DOMICILIO' })
  @IsIn(MODALIDADES_ENTREGA)
  modalidad_entrega!: ModalidadEntrega;

  @ApiPropertyOptional({
    example: 3,
    nullable: true,
    description: 'Obligatorio cuando modalidad_entrega es SUCURSAL; null para DOMICILIO',
  })
  @ValidateIf((o: CreateEnvioDto) => o.modalidad_entrega === 'SUCURSAL')
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  id_sede_destino?: number | null;

  @ApiPropertyOptional({ example: 'Calle 33 # 74-15 Apto 402' })
  @ValidateIf((o: CreateEnvioDto) => o.modalidad_entrega === 'DOMICILIO')
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  direccion_destino?: string;

  @ApiPropertyOptional({ example: 'Medellín' })
  @ValidateIf((o: CreateEnvioDto) => o.modalidad_entrega === 'DOMICILIO')
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  ciudad_destino?: string;

  @ApiProperty({ example: 2.5 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  peso_kg!: number;

  @ApiProperty({ example: 30 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  largo_cm!: number;

  @ApiProperty({ example: 20 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  ancho_cm!: number;

  @ApiProperty({ example: 15 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  alto_cm!: number;

  @ApiProperty({ example: 150000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor_declarado!: number;

  @ApiPropertyOptional({ example: 'Caja sellada con documentos' })
  @IsOptional()
  @IsString()
  observacion_estado?: string;
}
