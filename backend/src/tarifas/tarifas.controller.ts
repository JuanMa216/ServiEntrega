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
import { CreateTarifaDto } from './dto/create-tarifa.dto';
import { TarifasService } from './tarifas.service';

@ApiTags('Tarifas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
@Controller('tarifas')
export class TarifasController {
  constructor(private readonly tarifasService: TarifasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar parámetros de tarifa históricos y vigente' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.tarifasService.findAll(user);
  }

  @Post()
  @ApiOperation({ summary: 'Crear nuevo parámetro de tarifa' })
  @ApiResponse({ status: 201, description: 'Tarifa creada' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTarifaDto,
  ) {
    return this.tarifasService.create(user, dto);
  }

  @Patch(':id/activar')
  @ApiOperation({ summary: 'Activar una tarifa existente como única vigente' })
  activar(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.tarifasService.activar(user, id);
  }
}
