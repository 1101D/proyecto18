import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configurar } from './../src/configurar.js';
import { instanteLocal, partesLocales } from './../src/reservas/horario.js';

/** Próximo martes (el dentista atiende y no hay reservas de ejemplo a las 15:00). */
function proximoMartes(): string {
  for (let d = 2; d < 10; d++) {
    const p = partesLocales(new Date(Date.now() + d * 86_400_000));
    if (p.diaSemana === 2) return p.fecha;
  }
  throw new Error('sin martes');
}

describe('API de Reservas (e2e)', () => {
  let app: INestApplication;
  const fecha = proximoMartes();

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurar(app);
    await app.init();
  });
  afterAll(() => app.close());

  it('lista recursos y redirige / a /docs', async () => {
    const r = await request(app.getHttpServer()).get('/recursos').expect(200);
    expect(r.body.map((x: { id: string }) => x.id)).toContain('dentista');
    await request(app.getHttpServer()).get('/').expect(302).expect('Location', '/docs');
  });

  it('reserva, choca, cancela', async () => {
    const inicio = instanteLocal(fecha, 15 * 60).toISOString();
    const ok = await request(app.getHttpServer())
      .post('/reservas').send({ recursoId: 'dentista', cliente: 'Ana Pérez', inicio, duracion: 30 }).expect(201);
    const choque = await request(app.getHttpServer())
      .post('/reservas').send({ recursoId: 'dentista', cliente: 'Luis', inicio, duracion: 15 }).expect(409);
    expect(choque.body.error).toMatch(/choca/);
    const libres = await request(app.getHttpServer()).get(`/recursos/dentista/disponibilidad?fecha=${fecha}&duracion=30`).expect(200);
    expect(libres.body.horas_libres).not.toContain('15:00');
    await request(app.getHttpServer()).delete(`/reservas/${ok.body.id}`).expect(204);
    await request(app.getHttpServer()).get(`/reservas/${ok.body.id}`).expect(404);
  });

  it('valida los datos con mensajes en español', async () => {
    const r = await request(app.getHttpServer())
      .post('/reservas').send({ recursoId: 'dentista', cliente: 'A', inicio: 'mañana', duracion: 20, extra: 1 }).expect(400);
    expect(r.body.error).toBeTypeOf('string');
    expect(r.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(expect.arrayContaining(['cliente', 'inicio', 'duracion', 'extra']));
    await request(app.getHttpServer()).get('/recursos/nadie/disponibilidad?fecha=2027-01-11').expect(404);
  });
});
