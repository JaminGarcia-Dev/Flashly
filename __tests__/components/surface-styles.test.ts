import { getCardSurfaceStyle, getChatBubbleTheme, getProfileCardFinishStyle } from '@/components/appearance/surface-styles';
import type { Palette } from '@/constants/theme';

const darkPalette: Palette = {
  background: '#000000',
  card: '#121215',
  elevated: '#1A1A1E',
  label: '#FFFFFF',
  secondary: '#A1A1AA',
  tertiary: '#71717A',
  separator: 'rgba(255, 255, 255, 0.08)',
  fill: 'rgba(255, 255, 255, 0.07)',
  tintFill: 'rgba(212, 255, 0, 0.15)',
  bubble: '#18181D',
  success: '#34D399',
  danger: '#F87171',
  tint: '#D4FF00',
  onTint: '#000000',
  accentText: '#D4FF00',
  accentFill: 'rgba(212, 255, 0, 0.14)',
  accentBorder: 'rgba(212, 255, 0, 0.32)',
  glassBackground: 'rgba(18, 18, 21, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  media: '#0A0A0C',
  scrim: 'rgba(0, 0, 0, 0.75)',
  scheme: 'dark',
};

describe('Surface & Bubble Theme Helpers', () => {
  it('generates distinct card surface styles for filled, outline, and glass', () => {
    const filled = getCardSurfaceStyle('filled', darkPalette);
    const outline = getCardSurfaceStyle('outline', darkPalette);
    const glass = getCardSurfaceStyle('glass', darkPalette);

    expect(filled.backgroundColor).toBe(darkPalette.card);
    expect(outline.backgroundColor).toBe('transparent');
    expect(outline.borderColor).toBe(darkPalette.accentBorder);
    expect(glass.backgroundColor).toBe(darkPalette.fill);
    expect(glass.borderColor).toBe(darkPalette.glassBorder);
  });

  it('supports optional padding for public profile card finishes', () => {
    expect(getProfileCardFinishStyle('classic', darkPalette)).toBeUndefined();
    const voltPadded = getProfileCardFinishStyle('volt', darkPalette, { padded: true });
    expect(voltPadded?.borderColor).toBe(darkPalette.accentBorder);
    expect(voltPadded?.borderRadius).toBe(20);
  });

  it('produces readable text & gradient metadata for all chat bubble presets', () => {
    const gradient = getChatBubbleTheme('sunset', '#D4FF00', darkPalette);
    expect(gradient.gradientColors).toBeDefined();
    expect(gradient.textColor).toBe('#FFFFFF');

    const neon = getChatBubbleTheme('neon', '#00F0FF', darkPalette);
    expect(neon.gradientColors).toBeUndefined();
    expect(neon.textColor).toBe(darkPalette.label);
    expect(neon.bubbleStyle.borderColor).toBe(darkPalette.accentBorder);

    const classicVolt = getChatBubbleTheme('classic', '#D4FF00', darkPalette);
    expect(classicVolt.textColor).toBe('#FFFFFF');
    expect(classicVolt.bubbleStyle.backgroundColor).not.toBe('#D4FF00');
  });
});
