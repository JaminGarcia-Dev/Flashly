import { DomainError } from '@/domain/domain-error';
import { activePromotions, buildPromotion, DEFAULT_PROMOTIONS, isPromotionActive } from '@/domain/promotion';

const NOW = new Date(2026, 9, 15, 10, 0).getTime();
const DAY_MS = 24 * 60 * 60_000;

describe('promociones y convenios UTSV', () => {
  it('permite crear convenios permanentes ("para siempre")', () => {
    const built = buildPromotion(
      {
        businessName: 'Café Halcón',
        title: 'Descuento estudiante',
        description: 'Presenta tu perfil activo en barra.',
        discountBadge: '25% OFF',
        category: 'comida',
        location: 'Edificio A',
        couponCode: 'cafe25',
        durationPreset: 'permanent',
        isPlusExclusive: true,
      },
      'admin-1',
      NOW,
    );

    expect(built.isPermanent).toBe(true);
    expect(built.expiresAt).toBeUndefined();
    expect(built.validUntil).toBe('Para siempre');
    expect(built.couponCode).toBe('CAFE25');
    expect(isPromotionActive(built, NOW + 3650 * DAY_MS)).toBe(true);
  });

  it('calcula vigencia por días variables y oculta vencidas', () => {
    const built = buildPromotion(
      {
        businessName: 'Papelería Sur',
        title: 'Copias gratis',
        description: 'Hasta agotar existencia.',
        discountBadge: '2x1',
        category: 'papeleria',
        location: 'Frente al campus',
        couponCode: 'COPIA2X1',
        durationPreset: '3d',
      },
      'admin-1',
      NOW,
    );

    expect(built.isPermanent).toBe(false);
    expect(built.expiresAt).toBe(NOW + 3 * DAY_MS);
    expect(isPromotionActive(built, NOW + 2 * DAY_MS)).toBe(true);
    expect(isPromotionActive(built, NOW + 4 * DAY_MS)).toBe(false);
    expect(activePromotions([built], NOW + 4 * DAY_MS)).toEqual([]);
  });

  it('rechaza borradores incompletos antes de subir imagen', () => {
    expect(() =>
      buildPromotion(
        {
          businessName: 'A',
          title: 'Desc',
          description: 'Descripción válida',
          discountBadge: '10%',
          category: 'salud',
          location: 'Campus',
          couponCode: 'OK10',
          durationPreset: '7d',
        },
        'admin-1',
        NOW,
      ),
    ).toThrow(DomainError);
  });

  it('mantiene las muestras iniciales activas', () => {
    expect(DEFAULT_PROMOTIONS.length).toBeGreaterThanOrEqual(4);
  });
});
