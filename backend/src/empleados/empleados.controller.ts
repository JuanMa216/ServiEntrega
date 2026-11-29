import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { CreateEmpleadoDto } from './dto/create-empleado.dto';
import { UpdateEmpleadoDto } from './dto/update-empleado.dto';
import { EmpleadosService } from './empleados.service';

@ApiTags('Empleados')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
@Controller('empleados')
export class EmpleadosController {
  constructor(private readonly empleadosService: EmpleadosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar empleados y sus cuentas de acceso' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.empleadosService.findAll(user);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar nuevo empleado con cuenta de usuario (transaccional)' })
  @ApiResponse({ status: 201, description: 'Empleado creado' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateEmpleadoDto,
  ) {
    return this.empleadosService.create(user, dto);
  }

  @Patch(':dniNit')
  @ApiOperation({ summary: 'Actualizar datos laborales, sede o cuenta de un empleado' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('dniNit') dniNit: string,
    @Body() dto: UpdateEmpleadoDto,
  ) {
    return this.empleadosService.update(user, dniNit, dto);
  }
}
