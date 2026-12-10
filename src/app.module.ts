import { Module } from '@nestjs/common';
import { RecursosController, ReservasController } from './reservas/reservas.controller.js';
import { ReservasService } from './reservas/reservas.service.js';

@Module({
  controllers: [RecursosController, ReservasController],
  providers: [ReservasService],
})
export class AppModule {}
