import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useFontFaces, usePalette } from '@/constants/theme';

import { Txt, useTypeStyle } from './text';

type GlyphProps = {
  size?: number;
  glow?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Isotipo Oficial Flashly: 'Threads Minimalist Continuous 'f''
 * Monocromático de alta fidelidad: Trazo continuo fluido que forma la 'f'
 * y envuelve el glifo en un anillo de apertura óptica / flash universitario.
 */
export const FlashlyGlyph = ({ size = 36, glow = false, color, style }: GlyphProps) => {
  const c = usePalette();
  const isDark = c.scheme === 'dark';
  const glyphColor = color ?? (isDark ? '#FFFFFF' : '#000000');

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {glow ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
              borderRadius: size / 2,
              transform: [{ scale: 1.15 }],
            },
          ]}
        />
      ) : null}
      <Svg width={size} height={size} viewBox="0 0 200 200" fill="none">
        {/* Espina central de la 'f' y curvatura superior */}
        <Path
          d="M 128 42 C 96 42 78 66 78 104 V 162"
          stroke={glyphColor}
          strokeWidth="17"
          strokeLinecap="round"
        />
        {/* Bucle continuo orbital de apertura óptica y travesaño instantáneo */}
        <Path
          d="M 44 104 H 140 C 158 104 168 118 162 134 C 152 158 124 168 96 168 C 58 168 36 138 36 98 C 36 56 68 30 114 30 C 148 30 166 48 164 74"
          stroke={glyphColor}
          strokeWidth="14.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
};

type LogoProps = {
  size?: number;
  showWordmark?: boolean;
  orientation?: 'horizontal' | 'vertical';
  style?: StyleProp<ViewStyle>;
};

/**
 * Logotipo oficial Flashly con tipografía premium kerning continuo
 */
export const FlashlyLogo = ({ size = 32, showWordmark = true, orientation = 'horizontal', style }: LogoProps) => {
  const c = usePalette();
  const faces = useFontFaces();
  const titleStyle = useTypeStyle('title2');
  const isVertical = orientation === 'vertical';

  return (
    <View style={[styles.container, isVertical && styles.vertical, style]}>
      <FlashlyGlyph size={size} />
      {showWordmark ? (
        <View style={[styles.wordmarkRow, isVertical && styles.wordmarkVertical]}>
          <Txt style={[titleStyle, styles.brandTitle, { fontFamily: faces.heavy, color: c.label }]}>
            flash<Txt style={[titleStyle, styles.brandTitle, { fontFamily: faces.heavy, color: c.accentText }]}>ly</Txt>
          </Txt>
          <View style={[styles.sparkDot, { backgroundColor: c.accentText }]} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vertical: {
    flexDirection: 'column',
    gap: 6,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmarkVertical: {
    alignItems: 'center',
  },
  brandTitle: {
    letterSpacing: -0.8,
  },
  sparkDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 3,
    marginBottom: 4,
  },
});
