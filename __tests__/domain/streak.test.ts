import { calculateStreak, mergePublishedDays, recentDayIds } from '@/domain/streak';

describe('calculateStreak', () => {
  const ref = new Date('2026-11-09T12:00:00Z');

  it('devuelve racha 0 si no hay días publicados', () => {
    const s = calculateStreak([], ref);
    expect(s.count).toBe(0);
    expect(s.postedToday).toBe(false);
  });

  it('devuelve racha 1 si publicó hoy', () => {
    const s = calculateStreak(['2026-11-09'], ref);
    expect(s.count).toBe(1);
    expect(s.postedToday).toBe(true);
  });

  it('cuenta días consecutivos hacia atrás incluyendo hoy', () => {
    const s = calculateStreak(['2026-11-09', '2026-11-08', '2026-11-07'], ref);
    expect(s.count).toBe(3);
    expect(s.tier.icon).toBe('flame');
    expect(s.postedToday).toBe(true);
  });

  it('mantiene racha si publicó ayer pero aún no hoy', () => {
    const s = calculateStreak(['2026-11-08', '2026-11-07'], ref);
    expect(s.count).toBe(2);
    expect(s.postedToday).toBe(false);
  });

  it('se rompe la racha si hay días intermedios sin publicar', () => {
    const s = calculateStreak(['2026-11-09', '2026-11-06'], ref);
    expect(s.count).toBe(1);
  });

  it('asigna el tier de Leyenda UTSV con 30+ días', () => {
    const days: string[] = [];
    for (let i = 0; i < 35; i++) {
      const d = new Date(ref);
      d.setDate(d.getDate() - i);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      days.push(`${d.getFullYear()}-${m}-${day}`);
    }
    const s = calculateStreak(days, ref);
    expect(s.count).toBe(35);
    expect(s.tier.label).toBe('Leyenda UTSV');
    expect(s.tier.icon).toBe('crown');
  });
});

describe('mergePublishedDays y recentDayIds', () => {
  it('genera días recientes ordenados desde la fecha de referencia', () => {
    const days = recentDayIds(3, new Date('2026-11-14T12:00:00Z'));
    expect(days).toEqual(['2026-11-14', '2026-11-13', '2026-11-12']);
  });

  it('combina múltiples fuentes, elimina duplicados e inválidos y ordena ascendente', () => {
    const merged = mergePublishedDays([
      ['2026-11-13', 'invalido'],
      undefined,
      ['2026-11-14', '2026-11-12', '2026-11-13'],
    ]);
    expect(merged).toEqual(['2026-11-12', '2026-11-13', '2026-11-14']);
  });
});
