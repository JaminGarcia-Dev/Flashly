import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { resolveAccessibleTypography } from '@/domain/accessibility';
import {
  resolveFontFaceForWeight,
  type,
  useFontFaces,
  usePalette,
  VARIANT_WEIGHT,
  type TypeVariant,
} from '@/constants/theme';

/** Estilo tipográfico respetando tipografía, escala de texto (Normal / Grande / Extra) y Modo Calma. */
export const useTypeStyle = (variant: TypeVariant) => {
  const textScale = usePreferences((s) => s.textScale);
  const largeText = usePreferences((s) => s.largeText);
  const calmMode = usePreferences((s) => s.calmMode);
  const faces = useFontFaces();
  const base = type[variant];
  const fontFamily = faces[VARIANT_WEIGHT[variant]];
  const effectiveScale = textScale !== 'normal' ? textScale : largeText ? 'large' : 'normal';
  const metrics = resolveAccessibleTypography(base, effectiveScale, calmMode);
  return {
    ...base,
    ...metrics,
    fontFamily,
  };
};

type TxtProps = {
  variant?: TypeVariant;
  color?: string;
  center?: boolean;
  numberOfLines?: number;
  selectable?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
};

export const Txt = ({
  variant = 'body',
  color,
  center,
  numberOfLines,
  selectable,
  accessibilityRole,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  accessibilityLiveRegion,
  style,
  children,
}: TxtProps) => {
  const c = usePalette();
  const typeStyle = useTypeStyle(variant);
  const faces = useFontFaces();
  const flat = StyleSheet.flatten(style);

  const fontOverride: TextStyle | undefined =
    flat && !flat.fontFamily && flat.fontWeight
      ? { fontFamily: resolveFontFaceForWeight(faces, flat.fontWeight, VARIANT_WEIGHT[variant]), fontWeight: undefined }
      : flat?.fontFamily
        ? { fontWeight: undefined }
        : undefined;

  return (
    <Text
      numberOfLines={numberOfLines}
      selectable={selectable}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      accessibilityLiveRegion={accessibilityLiveRegion}
      style={[typeStyle, { color: color ?? c.label }, center && styles.center, style, fontOverride]}>
      {children}
    </Text>
  );
};

/** Entrada de texto que hereda automáticamente la tipografía activa de Flashly. */
export const TxtInput = ({ style, ...props }: TextInputProps) => {
  const faces = useFontFaces();
  return <TextInput {...props} style={[{ fontFamily: faces.regular }, style]} />;
};

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
