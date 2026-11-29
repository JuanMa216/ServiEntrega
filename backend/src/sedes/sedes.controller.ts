import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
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
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';
import { SedesService } from './sedes.service';

@ApiTags('Sedes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sedes')
export class SedesController {
  constructor(private readonly sedesService: SedesService) {}

  @Get('activas')
  @Roles('CLIENTE', 'EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar sedes activas disponibles' })
  findActivas(@CurrentUser() user: AuthenticatedUser) {
    return this.sedesService.findActivas(user);
  }

  @Get()
  @Roles('EMPLEADO', 'ADMINISTRADOR')
  @ApiOperation({ summary: 'Listar todas las sedes (activas e inactivas)' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.sedesService.findAll(user);
  }

  @Post()
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Crear nueva sede operativa' })
  @ApiResponse({ status: 201, description: 'Sede creada' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSedeDto,
  ) {
    return this.sedesService.create(user, dto);
  }

  @Patch(':id')
  @Roles('ADMINISTRADOR')
  @ApiOperation({ summary: 'Actualizar información o estado de una sede' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSedeDto,
  ) {
    return this.sedesService.update(user, id, dto);
  }
}
