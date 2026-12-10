import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class CrearReservaDto {
  @ApiProperty({ example: 'dentista', description: 'Id del recurso (ver GET /recursos)' })
  @IsString({ message: 'recursoId debe ser texto.' })
  recursoId: string;

  @ApiProperty({ example: 'Ana Pérez' })
  @IsString({ message: 'cliente debe ser texto.' })
  @Length(2, 80, { message: 'El nombre del cliente debe tener entre 2 y 80 caracteres.' })
  cliente: string;

  @ApiProperty({ example: '2026-12-14T10:00:00-03:00', description: 'Inicio con zona horaria (ISO 8601)' })
  @IsISO8601({ strict: true }, { message: 'inicio debe ser una fecha ISO, ej: 2026-12-14T10:00:00-03:00' })
  inicio: string;

  @ApiProperty({ example: 30, description: 'Duración en minutos (15 a 240, de 15 en 15)' })
  @IsInt({ message: 'La duración debe ser un número entero de minutos.' })
  @IsIn([15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240], { message: 'La duración debe ser de 15 a 240 minutos, en bloques de 15.' })
  duracion: number;

  @ApiPropertyOptional({ example: 'Control anual' })
  @IsOptional()
  @IsString()
  @Length(0, 200, { message: 'La nota puede tener hasta 200 caracteres.' })
  nota?: string;
}

export class DisponibilidadQuery {
  @ApiProperty({ example: '2026-12-14' })
  @IsISO8601({ strict: true }, { message: 'fecha debe ser AAAA-MM-DD.' })
  fecha: string;

  @ApiPropertyOptional({ example: 30, default: 30 })
  @IsOptional()
  @IsInt({ message: 'La duración debe ser un número entero.' })
  @Min(15)
  @Max(240)
  duracion?: number;
}
