import { filterSafeContent, REPORT_QUARANTINE_THRESHOLD, shouldQuarantine } from '@/domain/moderation';

describe('Moderation domain', () => {
  it('identifica correctamente el umbral de 3 reportes para cuarentena', () => {
    expect(shouldQuarantine(1)).toBe(false);
    expect(shouldQuarantine(2)).toBe(false);
    expect(shouldQuarantine(REPORT_QUARANTINE_THRESHOLD)).toBe(true);
    expect(shouldQuarantine(5)).toBe(true);
  });

  it('excluye del feed publicaciones en cuarentena o con 3+ reportes', () => {
    const items = [
      { id: '1', reports: [] },
      { id: '2', reports: ['u1', 'u2', 'u3'] }, // 3 reportes -> oculta
      { id: '3', quarantined: true }, // en cuarentena -> oculta
      { id: '4', reports: ['u1'] }, // 1 reporte -> visible
    ];

    const visible = filterSafeContent(items);
    expect(visible.map((i) => i.id)).toEqual(['1', '4']);
  });

  it('oculta la publicación al usuario que la reportó', () => {
    const items = [
      { id: '1', reports: ['u1'] },
      { id: '2', reports: ['u2'] },
    ];
    const forUser1 = filterSafeContent(items, 'u1');
    expect(forUser1.map((i) => i.id)).toEqual(['2']);
  });
});
