import { ChevronLeft, X } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsive } from '@/application/use-responsive';
import { space, usePalette } from '@/constants/theme';

import { IconButton } from './icon-button';
import { Txt } from './text';

/** Título grande al estilo iOS adaptable a PC/Móvil y texto ampliado. */
export const LargeHeader = ({ title, subtitle, left, right }: { title: string; subtitle?: string; left?: React.ReactNode; right?: React.ReactNode }) => {
  const c = usePalette();
  const { horizontalPadding, isLargeFont } = useResponsive();
  return (
    <View style={[styles.large, { paddingHorizontal: horizontalPadding }]}>
      <View style={styles.largeLeft}>
        {left ? <View style={styles.slotFixed}>{left}</View> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          {subtitle ? (
            <Txt variant="footnote" color={c.secondary} style={{ marginBottom: 2 }}>
              {subtitle}
            </Txt>
          ) : null}
          <Txt variant="largeTitle" numberOfLines={isLargeFont ? 2 : 1}>
            {title}
          </Txt>
        </View>
      </View>
      {right ? <View style={styles.actions}>{right}</View> : null}
    </View>
  );
};

/** Encabezado de secciones dentro de una pantalla. */
export const SectionHeader = ({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) => {
  const c = usePalette();
  return (
    <View style={styles.section}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="title2">{title}</Txt>
        {subtitle ? (
          <Txt variant="footnote" color={c.secondary}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {action ? <View style={styles.slotFixed}>{action}</View> : null}
    </View>
  );
};

type SheetHeaderProps = {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  closeLabel: string;
  right?: React.ReactNode;
  /** "back" para pantallas que entran desde la derecha (flecha), "close" para modales (X). */
  variant?: 'close' | 'back';
};

/** Encabezado de pantallas secundarias: cerrar o volver a la izquierda, título al centro, acción a la derecha. */
export const SheetHeader = ({ title, subtitle, onClose, closeLabel, right, variant = 'close' }: SheetHeaderProps) => {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const { iconSize } = useResponsive();
  const Icon = variant === 'back' ? ChevronLeft : X;
  return (
    <View style={[styles.sheet, { paddingTop: insets.top + space.sm, backgroundColor: c.background, borderBottomColor: c.separator }]}>
      <View style={styles.slotFixed}>
        <IconButton icon={<Icon size={iconSize(variant === 'back' ? 24 : 20)} color={c.label} />} label={closeLabel} onPress={onClose} size={36} />
      </View>
      <View style={styles.sheetTitle}>
        <Txt variant="headline" numberOfLines={2} center>
          {title}
        </Txt>
        {typeof subtitle === 'string' ? (
          <Txt variant="caption" color={c.secondary} numberOfLines={1} center>
            {subtitle}
          </Txt>
        ) : (
          subtitle
        )}
      </View>
      <View style={styles.sheetRight}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  large: { flexDirection: 'row', alignItems: 'center', paddingTop: space.sm, paddingBottom: space.md, gap: space.md, width: '100%' },
  largeLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: space.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexShrink: 0 },
  section: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md, width: '100%' },
  slotFixed: { flexShrink: 0 },
  sheet: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingBottom: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: space.md, width: '100%',
  },
  sheetTitle: { flex: 1, minWidth: 0, alignItems: 'center' },
  sheetRight: { minWidth: 36, flexShrink: 0, alignItems: 'flex-end' },
});
