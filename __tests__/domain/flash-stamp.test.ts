import {
  filterStampsByCategory,
  FLASH_STAMPS,
  getStampById,
  getStampIdFromText,
  isStampMessage,
} from '@/domain/flash-stamp';

describe('FlashStamp domain', () => {
  it('encuentra sellos por su ID', () => {
    const stamp = getStampById('stamp-halcon-fuego');
    expect(stamp).toBeDefined();
    expect(stamp?.name).toBe('Halcón en Llamas');
    expect(stamp?.category).toBe('campus');
  });

  it('filtra sellos por categoría', () => {
    const examStamps = filterStampsByCategory('examenes');
    expect(examStamps.length).toBeGreaterThan(0);
    expect(examStamps.every((s) => s.category === 'examenes')).toBe(true);

    const all = filterStampsByCategory('all');
    expect(all.length).toBe(FLASH_STAMPS.length);
  });

  it('detecta y parsea mensajes de sellos', () => {
    const msg = 'stamp:stamp-halcon-fuego';
    expect(isStampMessage(msg)).toBe(true);
    expect(getStampIdFromText(msg)).toBe('stamp-halcon-fuego');

    const normalText = 'Hola campus';
    expect(isStampMessage(normalText)).toBe(false);
  });
});
