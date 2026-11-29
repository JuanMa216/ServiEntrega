import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'DNI/NIT o correo electrónico del usuario',
    example: '2000000001',
  })
  @IsString()
  @IsNotEmpty()
  identificador!: string;

  @ApiProperty({
    description: 'Contraseña del usuario',
    example: 'ClaveDemo2026*',
  })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
