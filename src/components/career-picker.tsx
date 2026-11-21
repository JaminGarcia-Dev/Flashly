import { Check } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableScale, Txt } from '@/components/ui';
import { radius, space, usePalette } from '@/constants/theme';
import { UTSV_CAREERS, type UtsvCareer } from '@/domain/academic-support';

type CareerPickerProps = {
  value?: UtsvCareer;
  onChange: (career: UtsvCareer | undefined) => void;
  label?: string;
  helperText?: string;
  allowClear?: boolean;
};

/** Selector predefinido con la oferta educativa oficial de la UTSV para evitar errores de captura manual. */
export const CareerPicker = ({
  value,
  onChange,
  label = 'CARRERA',
  helperText,
  allowClear = true,
}: CareerPickerProps) => {
  const c = usePalette();
  const careers = useMemo(() => Object.values(UTSV_CAREERS), []);
  const selectedCareer = value ? UTSV_CAREERS[value] : undefined;

  return (
    <View style={styles.fieldGroup}>
      <Txt variant="footnote" color={c.secondary} style={styles.label}>
        {label}
      </Txt>
      <View style={styles.careerGrid}>
        {careers.map((item) => {
          const active = value === item.id;
          return (
            <PressableScale
              key={item.id}
              onPress={() => onChange(active && allowClear ? undefined : item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.name}
              style={[
                styles.careerPill,
                {
                  backgroundColor: active ? c.tintFill : c.card,
                  borderColor: active ? c.tint : c.separator,
                },
              ]}>
              <View style={[styles.careerDot, { backgroundColor: item.color }]} />
              <Txt
                variant="footnote"
                color={active ? c.accentText : c.label}
                style={{ fontWeight: active ? '700' : '500' }}>
                {item.shortName}
              </Txt>
              {active ? <Check size={14} color={c.tint} /> : null}
            </PressableScale>
          );
        })}
      </View>
      {selectedCareer ? (
        <Txt variant="caption" color={c.secondary} style={styles.helperText}>
          {selectedCareer.name}
        </Txt>
      ) : helperText ? (
        <Txt variant="caption" color={c.secondary} style={styles.helperText}>
          {helperText}
        </Txt>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  fieldGroup: { gap: space.xs },
  label: { marginLeft: 4, letterSpacing: 0.4, fontWeight: '600' },
  helperText: { marginLeft: 4, marginTop: 2 },
  careerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  careerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  careerDot: { width: 8, height: 8, borderRadius: 4 },
});
