import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSedeDto {
  @ApiProperty({ example: 'Sucursal Norte Bucaramanga', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre_comercial!: string;

  @ApiProperty({ example: 'Cra 27 # 34-10', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  direccion!: string;

  @ApiProperty({ example: 'Bucaramanga', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  ciudad!: string;

  @ApiProperty({ example: 'Santander', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  departamento!: string;

  @ApiProperty({ example: '6075550199', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  telefono_contacto!: string;

  @ApiProperty({ example: 'Lun-Sáb 08:00-18:00', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  horario_atencion!: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  activa?: boolean;
}
