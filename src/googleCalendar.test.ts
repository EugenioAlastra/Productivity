import { describe, expect, it } from 'vitest';
import { chooseSyncWinner, eventFingerprint } from './googleCalendar';

describe('reconciliación de Google Calendar', () => {
  it('conserva siempre la edición más reciente', () => {
    expect(chooseSyncWinner('2026-07-28T12:00:01Z', '2026-07-28T12:00:00Z')).toBe('local');
    expect(chooseSyncWinner('2026-07-28T12:00:00Z', '2026-07-28T12:00:01Z')).toBe('remote');
    expect(chooseSyncWinner('2026-07-28T12:00:00Z', '2026-07-28T12:00:00Z')).toBe('remote');
  });

  it('genera una huella estable para detectar duplicados', () => {
    const base = { title: ' Clase ', startsAt: '2026-07-28T10:00:00-03:00', endsAt: '2026-07-28T11:00:00-03:00', allDay: false };
    expect(eventFingerprint(base)).toBe(eventFingerprint({ ...base, title: 'clase', startsAt: '2026-07-28T13:00:00Z', endsAt: '2026-07-28T14:00:00Z' }));
  });
});
