import { ConflictException, HttpException, UnprocessableEntityException } from '@nestjs/common';

/** El mensaje en español que recibe el cliente. */
function mensaje(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    return ((e as HttpException).getResponse() as { error: string }).error;
  }
  return '(no falló)';
}
import { desfase, instanteLocal, partesLocales, seTopan } from './horario.js';
import { ReservasService } from './reservas.service.js';

describe('horario de Chile', () => {
  it('convierte hora local a instante y de vuelta, en verano e invierno', () => {
    expect(instanteLocal('2027-01-15', 9 * 60).toISOString()).toBe('2027-01-15T12:00:00.000Z'); // verano: UTC-3
    expect(instanteLocal('2027-07-15', 9 * 60).toISOString()).toBe('2027-07-15T13:00:00.000Z'); // invierno: UTC-4
    expect(partesLocales(new Date('2027-07-15T13:00:00Z'))).toEqual({ fecha: '2027-07-15', minutos: 540, diaSemana: 4 });
    expect(desfase(new Date('2027-01-15T12:00:00Z'))).toBe(-180);
  });

  it('detecta tramos que se topan (y los que solo se tocan no)', () => {
    expect(seTopan(0, 30, 15, 45)).toBe(true);
    expect(seTopan(0, 30, 30, 60)).toBe(false);
    expect(seTopan(10, 20, 0, 60)).toBe(true);
  });
});

describe('ReservasService', () => {
  const ahora = new Date('2027-01-10T12:00:00Z'); // domingo
  const lunes = '2027-01-11';
  let s: ReservasService;
  const reservar = (min: number, duracion = 30, recursoId = 'dentista', fecha = lunes) =>
    s.crear({ recursoId, cliente: 'Ana', inicio: instanteLocal(fecha, min).toISOString(), duracion }, ahora);

  beforeEach(() => {
    s = new ReservasService();
    (s as unknown as { reservas: unknown[] }).reservas = [];
  });

  it('reserva y rechaza la que choca', () => {
    reservar(10 * 60, 60);
    expect(() => reservar(10 * 60 + 30)).toThrow(ConflictException);
    expect(() => reservar(9 * 60 + 45)).toThrow(ConflictException);
    expect(reservar(11 * 60).cliente).toBe('Ana'); // justo al terminar la anterior: sí se puede
    expect(reservar(10 * 60, 30, 'kinesiologo').recursoId).toBe('kinesiologo'); // otro recurso: no choca
  });

  it('respeta horario, días de atención, bloques de 15 y el pasado', () => {
    expect(() => reservar(7 * 60 + 45)).toThrow(UnprocessableEntityException);
    expect(() => reservar(19 * 60 + 45, 30)).toThrow(UnprocessableEntityException);
    expect(mensaje(() => reservar(10 * 60 + 10))).toMatch(/15 en 15/);
    expect(mensaje(() => reservar(10 * 60, 30, 'dentista', '2027-01-16'))).toMatch(/no atiende/); // sábado
    expect(mensaje(() => reservar(10 * 60, 30, 'dentista', '2027-01-09'))).toMatch(/ya pasó/);
  });

  it('la disponibilidad no ofrece horas ocupadas', () => {
    reservar(10 * 60, 60);
    const d = s.disponibilidad('dentista', lunes, 30, ahora);
    expect(d.horas_libres).toContain('09:30');
    expect(d.horas_libres).not.toContain('09:45');
    expect(d.horas_libres).not.toContain('10:30');
    expect(d.horas_libres).toContain('11:00');
    expect(d.horas_libres.at(-1)).toBe('19:30');
    expect(s.disponibilidad('dentista', '2027-01-16', 30, ahora).atiende).toBe(false);
  });
});
