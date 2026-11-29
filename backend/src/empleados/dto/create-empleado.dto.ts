import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const ESTADOS_LABORALES = [
  'ACTIVO',
  'INACTIVO',
  'VACACIONES',
  'SUSPENDIDO',
] as const;
export type EstadoLaboral = (typeof ESTADOS_LABORALES)[number];

export const ROLES_EMPLEADO = ['EMPLEADO', 'ADMINISTRADOR'] as const;
export type RolEmpleado = (typeof ROLES_EMPLEADO)[number];

export class CreateEmpleadoDto {
  @ApiProperty({ example: '1000000099', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  dni_nit!: string;

  @ApiProperty({ example: 'Diego', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombres!: string;

  @ApiProperty({ example: 'Ramírez Soto', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  apellidos!: string;

  @ApiProperty({ example: '3109998877', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  telefono!: string;

  @ApiProperty({ example: 'diego.ramirez@servientrega.local', maxLength: 150 })
  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @ApiProperty({ example: 'Cra 80 # 12-30, Cali', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  direccion_residencia!: string;

  @ApiProperty({ example: 'Operario de Admisión', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  cargo_operativo!: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  id_sede!: number;

  @ApiPropertyOptional({ enum: ESTADOS_LABORALES, default: 'ACTIVO' })
  @IsOptional()
  @IsIn(ESTADOS_LABORALES)
  estado_laboral?: EstadoLaboral;

  @ApiPropertyOptional({ enum: ROLES_EMPLEADO, default: 'EMPLEADO' })
  @IsOptional()
  @IsIn(ROLES_EMPLEADO)
  rol?: RolEmpleado;

  @ApiProperty({ example: 'ClaveEmp2026*', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
