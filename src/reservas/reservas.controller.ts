import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CrearReservaDto, DisponibilidadQuery } from './dto.js';
import { ReservasService } from './reservas.service.js';

@ApiTags('Recursos')
@Controller('recursos')
export class RecursosController {
  constructor(private readonly servicio: ReservasService) {}

  @Get()
  @ApiOperation({ summary: 'Profesionales y servicios que se pueden reservar' })
  listar() {
    return this.servicio.recursos();
  }

  @Get(':id/disponibilidad')
  @ApiOperation({ summary: 'Horas libres de un día para cierta duración' })
  disponibilidad(@Param('id') id: string, @Query() q: DisponibilidadQuery) {
    return this.servicio.disponibilidad(id, q.fecha, q.duracion ?? 30);
  }
}

@ApiTags('Reservas')
@Controller('reservas')
export class ReservasController {
  constructor(private readonly servicio: ReservasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar reservas (filtros opcionales)' })
  @ApiQuery({ name: 'recursoId', required: false })
  @ApiQuery({ name: 'fecha', required: false, example: '2026-12-14' })
  listar(@Query('recursoId') recursoId?: string, @Query('fecha') fecha?: string) {
    return this.servicio.listar(recursoId, fecha);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver una reserva' })
  ver(@Param('id') id: string) {
    return this.servicio.buscar(id);
  }

  @Post()
  @ApiOperation({ summary: 'Reservar una hora (409 si choca con otra)' })
  crear(@Body() dto: CrearReservaDto) {
    return this.servicio.crear(dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Cancelar una reserva' })
  cancelar(@Param('id') id: string) {
    this.servicio.cancelar(id);
  }
}
