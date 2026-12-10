import { BadRequestException, INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Validación, errores en español y documentación Swagger en /docs. */
export function configurar(app: INestApplication) {
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      exceptionFactory: (errores) =>
        new BadRequestException({
          error: errores.flatMap((e) => Object.values(e.constraints ?? {}).map((m) => m.replace(/^property (\w+) should not exist$/, 'El campo "$1" no se acepta.')))[0] ?? 'Datos inválidos.',
          detalles: errores.map((e) => ({ campo: e.property, problemas: Object.values(e.constraints ?? {}) })),
        }),
    }),
  );
  const doc = new DocumentBuilder()
    .setTitle('API de Reservas de horas')
    .setDescription('Reserva horas con profesionales sin que dos reservas choquen. Horario de Chile (America/Santiago).')
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, doc));
  const http = app.getHttpAdapter();
  http.get('/', (_req: unknown, res: { redirect: (u: string) => void }) => res.redirect('/docs'));
}
