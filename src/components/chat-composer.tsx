import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUp, Camera, Mic, Sticker, Trash2 } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';

import { useLang } from '@/application/use-lang';
import { brand, radius, space, usePalette } from '@/constants/theme';
import { CHAT_MAX } from '@/domain/chat-message';

import { PressableScale, Txt, useTypeStyle } from './ui';

type ChatComposerProps = {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  bottomInset: number;
  onOpenStamps?: () => void;
  onSendImage?: () => void;
  onSendAudio?: () => void;
  isRecording?: boolean;
  recordingSec?: number;
  onCancelRecording?: () => void;
  onFinishRecording?: () => void;
};

const formatSec = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

/** Barra para escribir: crece con el texto y el botón de enviar aparece con un rebote. */
export const ChatComposer = ({
  value,
  onChange,
  onSend,
  bottomInset,
  onOpenStamps,
  onSendImage,
  onSendAudio,
  isRecording = false,
  recordingSec = 0,
  onCancelRecording,
  onFinishRecording,
}: ChatComposerProps) => {
  const c = usePalette();
  const { t } = useLang();
  const typeStyle = useTypeStyle('callout');
  const hasText = value.trim().length > 0;
  const left = CHAT_MAX - value.length;

  if (isRecording) {
    return (
      <View style={[styles.bar, { paddingBottom: bottomInset + space.sm, borderTopColor: c.separator, backgroundColor: c.background }]}>
        <PressableScale onPress={onCancelRecording} haptic="light" scaleTo={0.88} style={styles.toolBtn} accessibilityLabel="Cancelar grabación">
          <Trash2 size={20} color="#FF3B30" />
        </PressableScale>
        <View style={[styles.field, styles.recordingField, { backgroundColor: c.fill }]}>
          <View style={styles.recordDot} />
          <Txt variant="callout" style={{ fontWeight: '700', flex: 1 }}>
            Grabando audio... {formatSec(recordingSec)}
          </Txt>
        </View>
        <PressableScale onPress={onFinishRecording} haptic="medium" scaleTo={0.88} accessibilityLabel="Enviar nota de voz">
          <LinearGradient colors={[brand.violet, brand.magenta]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.send}>
            <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.6} />
          </LinearGradient>
        </PressableScale>
      </View>
    );
  }

  return (
    <View style={[styles.bar, { paddingBottom: bottomInset + space.sm, borderTopColor: c.separator, backgroundColor: c.background }]}>
      <View style={styles.actionButtons}>
        {onSendImage ? (
          <PressableScale onPress={onSendImage} haptic="light" scaleTo={0.88} style={styles.toolBtn}>
            <Camera size={20} color={c.secondary} />
          </PressableScale>
        ) : null}
        {onSendAudio ? (
          <PressableScale onPress={onSendAudio} haptic="light" scaleTo={0.88} style={styles.toolBtn}>
            <Mic size={20} color={c.secondary} />
          </PressableScale>
        ) : null}
        {onOpenStamps ? (
          <PressableScale
            onPress={onOpenStamps}
            haptic="light"
            scaleTo={0.88}
            accessibilityLabel="Sellos FlashStamps"
            style={[styles.toolBtn, { backgroundColor: c.accentFill }]}>
            <Sticker size={19} color={c.accentText} />
          </PressableScale>
        ) : null}
      </View>
      <View style={[styles.field, { backgroundColor: c.fill }]}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={t.chat.placeholder}
          placeholderTextColor={c.tertiary}
          selectionColor={c.tint}
          maxLength={CHAT_MAX}
          multiline
          accessibilityLabel={t.chat.placeholder}
          style={[typeStyle, styles.input, { color: c.label }]}
        />
        {left <= 40 ? (
          <Txt variant="caption" color={left <= 10 ? c.danger : c.tertiary} style={styles.counter}>
            {String(left)}
          </Txt>
        ) : null}
      </View>
      {hasText ? (
        <Animated.View entering={ZoomIn.springify().damping(14)} exiting={ZoomOut.duration(120)}>
          <PressableScale onPress={onSend} haptic="light" scaleTo={0.88} accessibilityLabel={t.chat.send}>
            <LinearGradient colors={[brand.violet, brand.magenta]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.send}>
              <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.6} />
            </LinearGradient>
          </PressableScale>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, paddingHorizontal: space.sm, paddingTop: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
  actionButtons: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingBottom: 2 },
  toolBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', minHeight: 40, borderRadius: radius.xl, borderCurve: 'continuous', paddingHorizontal: space.md },
  input: { flex: 1, maxHeight: 120, paddingTop: 9, paddingBottom: 9 },
  counter: { marginLeft: space.sm, marginBottom: 11 },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  recordingField: { alignItems: 'center', gap: space.sm, paddingVertical: 10 },
  recordDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF3B30' },
});
