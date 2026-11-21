import React from 'react';
import { StyleSheet, Text, TextInput, type StyleProp, type TextInputProps, type TextStyle } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import {
  LARGE_TEXT_SCALE,
  resolveFontFaceForWeight,
  type,
  useFontFaces,
  usePalette,
  VARIANT_WEIGHT,
  type TypeVariant,
} from '@/constants/theme';

/** Estilo tipográfico respetando la tipografía elegida y el ajuste de accesibilidad "Texto grande". */
export const useTypeStyle = (variant: TypeVariant) => {
  const largeText = usePreferences((s) => s.largeText);
  const faces = useFontFaces();
  const base = type[variant];
  const fontFamily = faces[VARIANT_WEIGHT[variant]];
  if (!largeText) return { ...base, fontFamily };
  return {
    ...base,
    fontFamily,
    fontSize: base.fontSize * LARGE_TEXT_SCALE,
    lineHeight: base.lineHeight * LARGE_TEXT_SCALE,
  };
};

type TxtProps = {
  variant?: TypeVariant;
  color?: string;
  center?: boolean;
  numberOfLines?: number;
  selectable?: boolean;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
};

export const Txt = ({ variant = 'body', color, center, numberOfLines, selectable, style, children }: TxtProps) => {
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
