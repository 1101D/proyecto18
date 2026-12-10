import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurar } from './configurar.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configurar(app);
  const puerto = Number(process.env.PORT ?? 8083);
  await app.listen(puerto);
  console.log(`API de Reservas en http://localhost:${puerto} (documentación en /docs)`);
}
await bootstrap();
