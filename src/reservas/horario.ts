// Horas en Chile (America/Santiago), con cambio de horario incluido.
export const ZONA = 'America/Santiago';
export const APERTURA = 8 * 60; // 08:00
export const CIERRE = 20 * 60; // 20:00
export const PASO = 15; // las horas van de 15 en 15 minutos

/** Minutos de diferencia con UTC en ese instante (Chile: -180 o -240). */
export function desfase(instante: Date): number {
  const texto = new Intl.DateTimeFormat('en-US', { timeZone: ZONA, timeZoneName: 'longOffset' })
    .formatToParts(instante)
    .find((p) => p.type === 'timeZoneName')!.value; // "GMT-03:00"
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(texto);
  if (!m) return 0;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

/** "2026-12-11" + 540 minutos → el instante de las 09:00 de ese día en Chile. */
export function instanteLocal(fecha: string, minutos: number): Date {
  const [a, m, d] = fecha.split('-').map(Number);
  const aproximado = Date.UTC(a, m - 1, d, 0, minutos);
  let instante = aproximado - desfase(new Date(aproximado)) * 60_000;
  instante = aproximado - desfase(new Date(instante)) * 60_000; // corrige si justo cambia el horario
  return new Date(instante);
}

/** El día (YYYY-MM-DD), los minutos desde medianoche y el día de la semana (1 = lunes) en Chile. */
export function partesLocales(instante: Date): { fecha: string; minutos: number; diaSemana: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
    }).formatToParts(instante).map((x) => [x.type, x.value]),
  );
  const dias: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute), diaSemana: dias[p.weekday] };
}

export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** ¿Se topan dos tramos? [a, b) y [c, d) */
export const seTopan = (a: number, b: number, c: number, d: number) => a < d && c < b;
