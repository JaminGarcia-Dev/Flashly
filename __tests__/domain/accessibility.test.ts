import {
  ACCESSIBILITY_PRESETS,
  buildAccessibleEventAnnouncement,
  buildAccessibleMomentAnnouncement,
  detectActiveAccessibilityPreset,
  getAccessiblePaletteOverrides,
  getTextScaleMultiplier,
  isMotionSuppressed,
  resolveAccessibleTypography,
  scaleIconSize,
} from '@/domain/accessibility';

describe('accesibilidad e inclusión sensorial', () => {
  it('detecta cada perfil predefinido y retorna null si es personalizado', () => {
    expect(detectActiveAccessibilityPreset(ACCESSIBILITY_PRESETS.blind_reader.settings)).toBe('blind_reader');
    expect(detectActiveAccessibilityPreset(ACCESSIBILITY_PRESETS.low_vision.settings)).toBe('low_vision');
    expect(detectActiveAccessibilityPreset(ACCESSIBILITY_PRESETS.colorblind.settings)).toBe('colorblind');
    expect(detectActiveAccessibilityPreset(ACCESSIBILITY_PRESETS.calm_autism.settings)).toBe('calm_autism');
    expect(detectActiveAccessibilityPreset(ACCESSIBILITY_PRESETS.standard.settings)).toBe('standard');

    expect(
      detectActiveAccessibilityPreset({
        ...ACCESSIBILITY_PRESETS.calm_autism.settings,
        voiceReadAloud: true,
      }),
    ).toBeNull();
  });

  it('escala la tipografía en Normal/Grande/Extra y aumenta el interlineado en Modo Calma TEA', () => {
    const base = { fontSize: 17, lineHeight: 23, letterSpacing: -0.3 };
    expect(resolveAccessibleTypography(base, 'normal', false)).toEqual(base);

    const large = resolveAccessibleTypography(base, 'large', false);
    expect(large.fontSize).toBeCloseTo(20.1, 1);
    expect(large.lineHeight).toBeCloseTo(27.1, 1);

    const xlargeCalm = resolveAccessibleTypography(base, 'xlarge', true);
    expect(xlargeCalm.fontSize).toBeGreaterThan(22.5);
    expect(xlargeCalm.lineHeight).toBeGreaterThan(xlargeCalm.fontSize * 1.35);
    expect(xlargeCalm.letterSpacing).toBe(0);

    expect(getTextScaleMultiplier('normal', false)).toBe(1);
    expect(getTextScaleMultiplier('normal', true)).toBe(1.18);
    expect(scaleIconSize(18, 'normal')).toBe(18);
    expect(scaleIconSize(18, 'large')).toBeGreaterThan(18);
    expect(scaleIconSize(18, 'xlarge')).toBeGreaterThan(scaleIconSize(18, 'large'));
  });

  it('suprime movimiento cuando reduceMotion o calmMode están activos', () => {
    expect(isMotionSuppressed(false, false)).toBe(false);
    expect(isMotionSuppressed(true, false)).toBe(true);
    expect(isMotionSuppressed(false, true)).toBe(true);
  });

  it('provee paletas seguras para Contraste AAA, Daltonismo (Okabe-Ito) y Calma TEA', () => {
    const hcLight = getAccessiblePaletteOverrides('light', 'high_contrast', false);
    expect(hcLight?.background).toBe('#FFFFFF');
    expect(hcLight?.label).toBe('#000000');

    const cbLight = getAccessiblePaletteOverrides('light', 'colorblind_safe', false);
    expect(cbLight?.success).toBe('#0072B2');
    expect(cbLight?.danger).toBe('#D55E00');
    expect(cbLight?.success).not.toBe(cbLight?.danger);

    const calmDark = getAccessiblePaletteOverrides('dark', 'default', true);
    expect(calmDark?.background).toBe('#121518');

    expect(getAccessiblePaletteOverrides('dark', 'default', false)).toBeNull();
  });

  it('construye resúmenes claros para lectores de pantalla y síntesis de voz', () => {
    const eventText = buildAccessibleEventAnnouncement(
      {
        kind: 'aviso',
        isPermanent: true,
        title: 'Convocatoria Becas 2026',
        description: 'Entrega de documentos en Servicios Escolares.',
        location: 'Edificio A',
      },
      'Todo el día',
      'Edificio A',
    );
    expect(eventText).toContain('Aviso fijo escolar: Convocatoria Becas 2026');
    expect(eventText).toContain('Horario: Todo el día');
    expect(eventText).toContain('Lugar: Edificio A');

    const momentText = buildAccessibleMomentAnnouncement(
      {
        authorName: 'Ana Ruiz',
        authorGroup: '10-A Software',
        caption: 'Programando el proyecto',
        location: 'Laboratorios',
        late: true,
      },
      'hace 5 min',
    );
    expect(momentText).toContain('Momento de Ana Ruiz');
    expect(momentText).toContain('publicado tarde');
    expect(momentText).toContain('Descripción: Programando el proyecto');
  });
});
