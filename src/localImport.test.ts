import { describe, expect, it } from 'vitest';
import { eventFromSpeech, eventsFromSpeech, parseScheduleText } from './localImport';

describe('interpretación local', () => {
  it('limpia el título y reconoce mañana y una hora de la mañana', () => {
    const event = eventFromSpeech('tengo una reunión a las 8 de la mañana con Messi', new Date('2026-07-20T18:00:00'));
    expect(event?.title).toBe('Reunión con Messi');
    expect(event?.startsAt.slice(0, 16)).toBe('2026-07-21T08:00');
  });

  it('interpreta líneas con día, rango horario y actividad', () => {
    const events = parseScheduleText(
      'Lunes 14-16 Ingeniería Legal Miércoles 18:00-20:00 Industrias y Servicios',
      { startsOn: '2026-07-20', endsOn: '2026-09-30', timezone: 'America/Argentina/Buenos_Aires' }
    );
    expect(events).toHaveLength(2);
    expect(events[0].title).toBe('Ingeniería Legal');
    expect(events[1].startsAt.slice(11, 16)).toBe('18:00');
  });

  it('interpreta una grilla tabular con días como columnas', () => {
    const events = parseScheduleText(
      'Hora\tLunes\tMiércoles\n08:00-10:00\tÁlgebra\tFísica\n10:00-12:00\t-\tLaboratorio',
      { startsOn: '2026-07-20', endsOn: '2026-09-30', timezone: 'America/Argentina/Buenos_Aires' }
    );
    expect(events.map(event => event.title)).toEqual(['Álgebra', 'Física', 'Laboratorio']);
  });

  it('interpreta varios eventos en una misma transcripción', () => {
    const events = eventsFromSpeech(
      'mañana reunión a las 8 con Ana y mañana clase a las 10 de la mañana',
      new Date('2026-07-20T18:00:00')
    );
    expect(events).toHaveLength(2);
    expect(events.map(event => event.startsAt.slice(11, 16))).toEqual(['08:00', '10:00']);
  });
});
