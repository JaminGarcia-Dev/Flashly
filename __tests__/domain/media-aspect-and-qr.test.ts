import { buildEvent } from '@/domain/event';
import {
  aspectFromDimensions,
  clampCoverAspect,
  COVER_ASPECT_OPTIONS,
  resolveCoverAspect,
} from '@/domain/media-aspect';
import { buildPromotion } from '@/domain/promotion';
import { buildPromoQrPayload, buildQrSvgPath } from '@/domain/promo-qr';

const NOW = new Date(2026, 9, 15, 10, 0).getTime();

describe('proporciones dinámicas de portada', () => {
  it('calcula y acota la relación de aspecto a partir de las dimensiones reales', () => {
    expect(aspectFromDimensions(1200, 1600)).toBeCloseTo(0.75, 3);
    expect(aspectFromDimensions(1920, 1080)).toBeCloseTo(16 / 9, 3);
    expect(aspectFromDimensions(0, 100)).toBeUndefined();
    expect(aspectFromDimensions(100, -10)).toBeUndefined();

    // Acota extremos para no romper tarjetas
    expect(clampCoverAspect(0.2)).toBe(0.55);
    expect(clampCoverAspect(4.5)).toBe(2.2);
    expect(clampCoverAspect(undefined)).toBeCloseTo(16 / 9, 3);
  });

  it('resuelve presets de proporción y usa la relación natural en modo Original', () => {
    expect(resolveCoverAspect('auto', 0.8)).toBeCloseTo(0.8, 3);
    expect(resolveCoverAspect('1:1', 0.8)).toBe(1);
    expect(resolveCoverAspect('4:5', 1.77)).toBe(0.8);
    expect(resolveCoverAspect('3:4', 1.77)).toBe(0.75);
    expect(resolveCoverAspect('4:3', 0.75)).toBeCloseTo(4 / 3, 3);
    expect(resolveCoverAspect('16:9', 0.75)).toBeCloseTo(16 / 9, 3);
    expect(COVER_ASPECT_OPTIONS.map((o) => o.id)).toEqual(['auto', '16:9', '4:3', '1:1', '4:5', '3:4']);
  });

  it('conserva imageAspect e imageFit opcionales al construir eventos y promociones', () => {
    const builtEvent = buildEvent(
      {
        title: 'Feria de Proyectos STEM',
        description: 'Cartel vertical tamaño carta',
        location: 'Auditorio',
        startsAt: NOW + 3600_000,
        durationMinutes: 90,
        imageAspect: 0.75,
        imageFit: 'contain',
      },
      'admin-1',
      NOW,
    );
    expect(builtEvent.imageAspect).toBe(0.75);
    expect(builtEvent.imageFit).toBe('contain');

    const builtPromo = buildPromotion(
      {
        businessName: 'Cafetería Central',
        title: 'Combo Desayuno',
        description: 'Presenta tu código QR en barra',
        discountBadge: '20% OFF',
        category: 'comida',
        location: 'Edificio B',
        couponCode: 'stem20',
        durationPreset: '7d',
        imageAspect: 0.8,
        imageFit: 'contain',
      },
      'admin-1',
      NOW,
    );
    expect(builtPromo.imageAspect).toBe(0.8);
    expect(builtPromo.imageFit).toBe('contain');
  });
});

describe('generador de código QR para convenios y promociones', () => {
  it('genera una matriz QR válida y ruta SVG no vacía', () => {
    const qr = buildQrSvgPath('FLASHLY-UTSV|COMBO|CAFE20|22301234', 200);
    expect(qr.moduleCount).toBeGreaterThanOrEqual(21);
    expect(qr.path.startsWith('M')).toBe(true);
    expect(qr.path.length).toBeGreaterThan(100);
  });

  it('construye un payload legible con datos del convenio sin exponer correo institucional', () => {
    const payload = buildPromoQrPayload(
      {
        id: 'promo-1',
        businessName: 'Papelería Halcón',
        title: 'Impresiones 2x1',
        description: 'Válido en copias e impresiones B/N',
        discountBadge: '2x1',
        category: 'papeleria',
        location: 'Frente a rectoría',
        couponCode: 'HALCON2X1',
        validUntil: 'Para siempre',
        isPermanent: true,
        isPlusExclusive: false,
        createdBy: 'admin-1',
        createdAt: NOW,
      },
      {
        uid: 'u-1',
        name: 'Ana López',
        email: 'ana@alumnos.utsv.edu.mx',
        verified: true,
      } as never,
    );

    expect(payload).toContain('HALCON2X1');
    expect(payload).toContain('Papelería Halcón');
    expect(payload).toContain('"verificado":true');
    expect(payload).not.toContain('ana@alumnos.utsv.edu.mx');
  });
});
