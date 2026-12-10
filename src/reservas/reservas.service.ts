import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { APERTURA, CIERRE, PASO, hhmm, instanteLocal, partesLocales, seTopan } from './horario.js';
import { CrearReservaDto } from './dto.js';

export interface Recurso {
  id: string;
  nombre: string;
  especialidad: string;
  dias: number[]; // 1 = lunes … 7 = domingo
}

export interface Reserva {
  id: string;
  recursoId: string;
  cliente: string;
  inicio: string;
  fin: string;
  duracion: number;
  nota?: string;
  creada: string;
}

export const RECURSOS: Recurso[] = [
  { id: 'dentista', nombre: 'Dra. Carolina Soto', especialidad: 'Dentista', dias: [1, 2, 3, 4, 5] },
  { id: 'kinesiologo', nombre: 'Klgo. Matías Rojas', especialidad: 'Kinesiología', dias: [1, 3, 5, 6] },
  { id: 'peluqueria', nombre: 'Peluquería Estilo', especialidad: 'Corte y peinado', dias: [2, 3, 4, 5, 6] },
];

/**
 * Las reservas viven en memoria (es una demo). Node atiende un pedido a la vez
 * en este código sincrónico, así que revisar el choque y guardar ocurre sin que
 * otra reserva se cuele entremedio.
 */
@Injectable()
export class ReservasService {
  private reservas: Reserva[] = [];

  constructor() {
    this.ejemplos();
  }

  recursos() {
    return RECURSOS;
  }

  recurso(id: string): Recurso {
    const r = RECURSOS.find((x) => x.id === id);
    if (!r) throw new NotFoundException({ error: `No existe el recurso "${id}". Mira GET /recursos.` });
    return r;
  }

  listar(recursoId?: string, fecha?: string): Reserva[] {
    return this.reservas
      .filter((r) => !recursoId || r.recursoId === recursoId)
      .filter((r) => !fecha || partesLocales(new Date(r.inicio)).fecha === fecha)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  buscar(id: string): Reserva {
    const r = this.reservas.find((x) => x.id === id);
    if (!r) throw new NotFoundException({ error: `No existe la reserva ${id}.` });
    return r;
  }

  crear(dto: CrearReservaDto, ahora = new Date()): Reserva {
    const recurso = this.recurso(dto.recursoId);
    const inicio = new Date(dto.inicio);
    const fin = new Date(inicio.getTime() + dto.duracion * 60_000);
    const local = partesLocales(inicio);

    if (inicio <= ahora) throw new UnprocessableEntityException({ error: 'No se puede reservar una hora que ya pasó.' });
    if (!recurso.dias.includes(local.diaSemana)) {
      throw new UnprocessableEntityException({ error: `${recurso.nombre} no atiende ese día.` });
    }
    if (local.minutos % PASO !== 0) {
      throw new UnprocessableEntityException({ error: `Las horas van de ${PASO} en ${PASO} minutos (ej: 10:00, 10:15).` });
    }
    if (local.minutos < APERTURA || local.minutos + dto.duracion > CIERRE) {
      throw new UnprocessableEntityException({ error: `El horario de atención es de ${hhmm(APERTURA)} a ${hhmm(CIERRE)}.` });
    }

    const choque = this.reservas.find(
      (r) => r.recursoId === recurso.id && seTopan(inicio.getTime(), fin.getTime(), Date.parse(r.inicio), Date.parse(r.fin)),
    );
    if (choque) {
      throw new ConflictException({
        error: `Esa hora choca con otra reserva (${hhmm(partesLocales(new Date(choque.inicio)).minutos)}–${hhmm(partesLocales(new Date(choque.fin)).minutos)}).`,
        choca_con: { inicio: choque.inicio, fin: choque.fin },
      });
    }

    const reserva: Reserva = {
      id: randomUUID(),
      recursoId: recurso.id,
      cliente: dto.cliente.trim(),
      inicio: inicio.toISOString(),
      fin: fin.toISOString(),
      duracion: dto.duracion,
      ...(dto.nota ? { nota: dto.nota.trim() } : {}),
      creada: ahora.toISOString(),
    };
    this.reservas.push(reserva);
    return reserva;
  }

  cancelar(id: string): void {
    this.buscar(id);
    this.reservas = this.reservas.filter((r) => r.id !== id);
  }

  /** Horas libres de un día, para una duración dada. */
  disponibilidad(recursoId: string, fecha: string, duracion = 30, ahora = new Date()) {
    const recurso = this.recurso(recursoId);
    const diaSemana = partesLocales(instanteLocal(fecha, 12 * 60)).diaSemana;
    const base = { recurso: recurso.id, fecha, duracion };
    if (!recurso.dias.includes(diaSemana)) return { ...base, atiende: false, horas_libres: [] as string[] };
    const ocupadas = this.listar(recurso.id, fecha).map((r) => [Date.parse(r.inicio), Date.parse(r.fin)]);
    const libres: string[] = [];
    for (let m = APERTURA; m + duracion <= CIERRE; m += PASO) {
      const ini = instanteLocal(fecha, m).getTime(), fin = ini + duracion * 60_000;
      if (ini > ahora.getTime() && !ocupadas.some(([a, b]) => seTopan(ini, fin, a, b))) libres.push(hhmm(m));
    }
    return { ...base, atiende: true, horas_libres: libres };
  }

  /** Algunas reservas de ejemplo en los próximos días hábiles. */
  private ejemplos() {
    const ahora = new Date();
    const ejemplos: Array<[string, string, number, number]> = [
      ['dentista', 'Javiera Muñoz', 10 * 60, 30],
      ['dentista', 'Pedro Lagos', 11 * 60, 60],
      ['kinesiologo', 'Rosa Díaz', 9 * 60, 45],
      ['peluqueria', 'Tomás Vera', 16 * 60, 30],
    ];
    for (let dias = 1, puestos = 0; dias <= 7 && puestos < ejemplos.length; dias++) {
      const fecha = partesLocales(new Date(ahora.getTime() + dias * 86_400_000)).fecha;
      for (const [recursoId, cliente, min, dur] of ejemplos) {
        try {
          this.crear({ recursoId, cliente, inicio: instanteLocal(fecha, min).toISOString(), duracion: dur }, ahora);
          puestos++;
        } catch {
          /* ese recurso no atiende ese día: se prueba al siguiente */
        }
      }
    }
  }
}
