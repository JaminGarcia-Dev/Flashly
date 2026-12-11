import { Volume2, VolumeX } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { useSpeechReader } from '@/application/speak';
import { useLang } from '@/application/use-lang';
import { useResponsive } from '@/application/use-responsive';
import { radius, usePalette } from '@/constants/theme';

import { PressableScale } from './pressable-scale';
import { Txt } from './text';

type SpeakButtonProps = {
  id: string;
  text: string;
  /** Por defecto solo se muestra cuando el usuario activó "Lectura en voz alta". */
  alwaysShow?: boolean;
  compact?: boolean;
};

/** Botón accesible "Escuchar / Detener" adaptado a texto ampliado y Safari/PWA iOS. */
export const SpeakButton = ({ id, text, alwaysShow = false, compact = true }: SpeakButtonProps) => {
  const c = usePalette();
  const { lang } = useLang();
  const { iconSize, textMultiplier } = useResponsive();
  const voiceReadAloud = usePreferences((s) => s.voiceReadAloud);
  const { supported, speakingId, toggle } = useSpeechReader(lang);

  if (!supported || (!alwaysShow && !voiceReadAloud) || !text.trim()) return null;

  const isPlaying = speakingId === id;
  const glyphSize = iconSize(compact ? 15 : 17);
  return (
    <PressableScale
      onPress={() => toggle(id, text)}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={isPlaying ? 'Detener lectura en voz alta' : 'Escuchar en voz alta'}
      accessibilityState={{ selected: isPlaying }}
      style={[
        styles.pill,
        {
          minHeight: Math.round((compact ? 32 : 38) * (1 + (textMultiplier - 1) * 0.45)),
          backgroundColor: isPlaying ? c.tint : c.accentFill,
          borderColor: c.accentBorder,
        },
      ]}>
      <View style={styles.iconSlot}>
        {isPlaying ? <VolumeX size={glyphSize} color={c.onTint} /> : <Volume2 size={glyphSize} color={c.accentText} />}
      </View>
      <Txt variant="caption" color={isPlaying ? c.onTint : c.accentText} style={styles.label}>
        {isPlaying ? 'Detener' : 'Escuchar'}
      </Txt>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  iconSlot: { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '700', flexShrink: 1 },
});
