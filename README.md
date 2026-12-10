# 📅 API de Reservas de horas — NestJS + TypeScript

Reserva horas con profesionales (dentista, kinesiólogo, peluquería…) **sin que dos
reservas choquen**, respetando días y horario de atención en **hora de Chile**.

![Documentación Swagger](captura.png)

## Qué tiene

- **NestJS 12** (TypeScript, módulos ESM) con documentación **Swagger** en `/docs`.
- **Sin choques:** si una hora se topa con otra reserva del mismo profesional,
  responde `409` e indica con cuál choca. Las que solo se tocan (10:00–10:30 y
  10:30–11:00) sí se permiten.
- **Disponibilidad:** las horas libres de un día para la duración que pidas.
- **Hora de Chile** (`America/Santiago`) con cambio de horario verano/invierno,
  usando solo `Intl` (sin librerías de fechas).
- Reglas: horario 08:00–20:00, bloques de 15 minutos, días que atiende cada
  profesional y nada en el pasado.
- **Validación** con `class-validator` y mensajes en español; rechaza campos extra.
- **8 tests**: 5 de la lógica (Vitest) y 3 de la API completa (Supertest).

## API

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/recursos` | Profesionales que se pueden reservar |
| `GET` | `/recursos/:id/disponibilidad?fecha=2026-12-14&duracion=30` | Horas libres |
| `GET` | `/reservas?recursoId=&fecha=` | Listar reservas |
| `POST` | `/reservas` | `{ "recursoId": "dentista", "cliente": "Ana", "inicio": "2026-12-14T10:00:00-03:00", "duracion": 30 }` |
| `GET` | `/reservas/:id` | Ver una reserva |
| `DELETE` | `/reservas/:id` | Cancelar |

Las reservas se guardan en memoria (es una demo): al reiniciar vuelven las de ejemplo.

## Correr

```bash
npm install
npm test && npm run test:e2e
npm run build && npm run start:prod      # http://localhost:8083/docs
```

---
Proyecto 18 del portafolio de [dangrares.cl](https://dangrares.cl).
