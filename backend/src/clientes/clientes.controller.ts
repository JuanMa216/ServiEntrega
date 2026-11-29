import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { ClientesService } from './clientes.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

@ApiTags('Clientes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('EMPLEADO', 'ADMINISTRADOR')
@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar clientes registrados' })
  @ApiQuery({ name: 'search', required: false })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
  ) {
    return this.clientesService.findAll(user, search);
  }

  @Get(':dniNit')
  @ApiOperation({ summary: 'Consultar un cliente por DNI/NIT' })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('dniNit') dniNit: string,
  ) {
    return this.clientesService.findOne(user, dniNit);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar nuevo cliente (sp_registrar_cliente)' })
  @ApiResponse({ status: 201, description: 'Cliente registrado' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateClienteDto,
  ) {
    return this.clientesService.create(user, dto);
  }

  @Patch(':dniNit')
  @ApiOperation({ summary: 'Actualizar datos de contacto de un cliente' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('dniNit') dniNit: string,
    @Body() dto: UpdateClienteDto,
  ) {
    return this.clientesService.update(user, dniNit, dto);
  }
}
