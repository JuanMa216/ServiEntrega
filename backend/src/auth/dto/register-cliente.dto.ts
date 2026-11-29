import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterClienteDto {
  @ApiProperty({ example: '3000000001', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  dni_nit!: string;

  @ApiProperty({ example: 'Juan', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombres!: string;

  @ApiProperty({ example: 'Pérez Gómez', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  apellidos!: string;

  @ApiProperty({ example: '3150001122', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  telefono!: string;

  @ApiProperty({ example: 'juan.perez@correo.com', maxLength: 150 })
  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @ApiProperty({ example: 'Cra 10 # 20-30, Bogotá', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  direccion_residencia!: string;

  @ApiProperty({ example: 'MiClaveSegura2026*', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password!: string;
}
