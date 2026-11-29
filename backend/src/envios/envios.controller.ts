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
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/auth-user.type';
import { CotizarEnvioDto } from './dto/cotizar-envio.dto';
import { CreateEnvioDto } from './dto/create-envio.dto';
import { FilterEnviosDto } from './dto/filter-envios.dto';
import { UpdateEstadoEnvioDto } from './dto/update-estado-envio.dto';
import { EnviosService } from './envios.service';

@ApiTags('Envíos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('envios')
export class EnviosController {
  constructor(private readonly enviosService: EnviosService) {}

  @Get('cotizar')
  @Roles('CLIENTE', 'EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Cotizar flete determinísticamente (peso real vs volumétrico + seguro)' })
  @ApiResponse({ status: 200, description: 'Desglose de cotización de flete' })
  cotizar(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: CotizarEnvioDto,
  ) {
    return this.enviosService.cotizar(user, query);
  }

  @Get()
  @Roles('CLIENTE', 'EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar envíos visibles según rol y política RLS' })
  @ApiResponse({ status: 200, description: 'Listado de envíos filtrados' })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FilterEnviosDto,
  ) {
    return this.enviosService.findAll(user, query);
  }

  @Get(':numeroGuia')
  @Roles('CLIENTE', 'EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Consultar detalle de guía autenticada (protegido por RLS)' })
  @ApiResponse({ status: 200, description: 'Detalle del envío' })
  @ApiResponse({ status: 404, description: 'Guía no encontrada o sin acceso' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('numeroGuia') numeroGuia: string,
  ) {
    return this.enviosService.findOne(user, numeroGuia);
  }

  @Post()
  @Roles('EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Registrar admisión de nuevo envío' })
  @ApiResponse({ status: 201, description: 'Envío admitido y guía generada' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateEnvioDto,
  ) {
    return this.enviosService.create(user, dto);
  }

  @Patch(':numeroGuia/estado')
  @Roles('EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Actualizar estado operativo o registrar novedad de un envío' })
  @ApiResponse({ status: 200, description: 'Estado de envío actualizado' })
  @ApiResponse({ status: 400, description: 'Transición inválida o guía inexistente/entregada' })
  updateEstado(
    @CurrentUser() user: AuthenticatedUser,
    @Param('numeroGuia') numeroGuia: string,
    @Body() dto: UpdateEstadoEnvioDto,
  ) {
    return this.enviosService.updateEstado(user, numeroGuia, dto);
  }
}
