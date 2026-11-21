import { Image, type ImageLoadEventData } from 'expo-image';
import { ImagePlus, Maximize2, RefreshCw, Trash2 } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useLang } from '@/application/use-lang';
import { radius, space, usePalette } from '@/constants/theme';
import {
  aspectFromDimensions,
  COVER_ASPECT_OPTIONS,
  resolveCoverAspect,
  type CoverAspectPreset,
  type CoverFitMode,
} from '@/domain/media-aspect';

import { ChoiceChip, PressableScale, Txt } from '../ui';

type CoverPickerProps = {
  uri: string | null;
  naturalAspect?: number;
  aspectPreset?: CoverAspectPreset;
  fitMode?: CoverFitMode;
  onChangeAspect?: (preset: CoverAspectPreset) => void;
  onChangeFit?: (fit: CoverFitMode) => void;
  onMeasureAspect?: (ratio: number) => void;
  onPick: () => void;
  onRemove: () => void;
};

/**
 * Portada adaptable para eventos y promociones: conserva la imagen completa de cualquier hoja/flyer
 * y permite redimensionar su relación de aspecto y ajuste en tiempo real.
 */
export const CoverPicker = ({
  uri,
  naturalAspect,
  aspectPreset = 'auto',
  fitMode = 'contain',
  onChangeAspect,
  onChangeFit,
  onMeasureAspect,
  onPick,
  onRemove,
}: CoverPickerProps) => {
  const c = usePalette();
  const { t } = useLang();

  if (!uri) {
    return (
      <PressableScale
        onPress={onPick}
        haptic="light"
        accessibilityLabel={t.admin.addCover}
        style={[styles.empty, { borderColor: c.tint, backgroundColor: c.tintFill }]}>
        <ImagePlus size={30} color={c.tint} />
        <Txt variant="headline" color={c.tint}>
          {t.admin.addCover}
        </Txt>
        <Txt variant="footnote" color={c.secondary} style={{ textAlign: 'center', paddingHorizontal: space.md }}>
          Acepta hojas, flyers verticales, cuadrados u horizontales sin recortarlos a la fuerza
        </Txt>
      </PressableScale>
    );
  }

  const previewAspect = resolveCoverAspect(aspectPreset, naturalAspect);

  const handleLoad = (e: ImageLoadEventData) => {
    const measured = aspectFromDimensions(e.source?.width, e.source?.height);
    if (measured && onMeasureAspect) onMeasureAspect(measured);
  };

  return (
    <Animated.View entering={FadeIn.duration(220)} style={{ gap: space.sm }}>
      <View style={[styles.preview, { aspectRatio: previewAspect, backgroundColor: c.fill, borderColor: c.separator }]}>
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit={fitMode}
          transition={200}
          onLoad={handleLoad}
        />
        <View style={styles.actions}>
          <PressableScale onPress={onPick} haptic="light" accessibilityLabel={t.admin.changeCover} style={styles.action}>
            <RefreshCw size={15} color="#FFFFFF" />
            <Txt variant="subhead" color="#FFFFFF">
              {t.admin.changeCover}
            </Txt>
          </PressableScale>
          <PressableScale onPress={onRemove} haptic="light" accessibilityLabel={t.admin.removeCover} style={styles.action}>
            <Trash2 size={15} color="#FFFFFF" />
            <Txt variant="subhead" color="#FFFFFF">
              {t.admin.removeCover}
            </Txt>
          </PressableScale>
        </View>
      </View>

      {onChangeAspect || onChangeFit ? (
        <View style={[styles.controlsBox, { backgroundColor: c.fill, borderColor: c.separator }]}>
          {onChangeAspect ? (
            <View style={{ gap: 6 }}>
              <View style={styles.controlLabel}>
                <Maximize2 size={13} color={c.secondary} />
                <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
                  PROPORCIÓN / TAMAÑO DE HOJA
                </Txt>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {COVER_ASPECT_OPTIONS.map((opt) => (
                  <ChoiceChip
                    key={opt.id}
                    label={opt.label}
                    selected={aspectPreset === opt.id}
                    onPress={() => onChangeAspect(opt.id)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {onChangeFit ? (
            <View style={styles.fitRow}>
              <Txt variant="caption" color={c.secondary} style={{ fontWeight: '700' }}>
                AJUSTE:
              </Txt>
              <ChoiceChip
                label="Hoja completa"
                selected={fitMode === 'contain'}
                onPress={() => onChangeFit('contain')}
              />
              <ChoiceChip
                label="Llenar marco"
                selected={fitMode === 'cover'}
                onPress={() => onChangeFit('cover')}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  empty: {
    minHeight: 148,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: space.lg,
  },
  preview: {
    width: '100%',
    maxHeight: 420,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  actions: { position: 'absolute', right: space.md, bottom: space.md, flexDirection: 'row', gap: space.sm },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  controlsBox: {
    padding: space.sm,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: space.sm,
  },
  controlLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipsRow: { gap: space.xs },
  fitRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
});
