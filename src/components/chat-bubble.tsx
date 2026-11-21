import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock3, Pause, Play } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { usePreferences } from '@/application/preferences-store';
import { useLang } from '@/application/use-lang';
import { useResolvedAvatar } from '@/application/use-resolved-avatar';
import { useHoldMenuProps, WEB_NO_SELECT_STYLE } from '@/application/web-hold';
import { getChatBubbleTheme } from '@/components/appearance/surface-styles';
import { ACCENTS, brand, radius, space, usePalette } from '@/constants/theme';
import { BUBBLE_SHAPES } from '@/domain/personalization';
import { parseAudioMessage, type ChatRow } from '@/domain/chat-message';
import { getStampIdFromText, isStampMessage } from '@/domain/flash-stamp';

import { StampView } from './stamps/stamp-view';
import { chatDay, clock } from './time-format';
import { Avatar, Txt } from './ui';

type MessageRow = Extract<ChatRow, { kind: 'message' }>;

type ChatBubbleProps = {
  row: MessageRow;
  failed: boolean;
  /** Recién llegado: entra con animación. Los del historial aparecen sin moverse. */
  fresh: boolean;
  isPlayingAudio?: boolean;
  onToggleAudio?: (messageId: string, url?: string) => void;
  onLongPress: (row: MessageRow) => void;
  onRetry: (row: MessageRow) => void;
};


/** Burbuja estilo iMessage: agrupa mensajes seguidos, nombre arriba y foto abajo del grupo. */
export const ChatBubble = memo(({ row, failed, fresh, isPlayingAudio, onToggleAudio, onLongPress, onRetry }: ChatBubbleProps) => {
  const c = usePalette();
  const { t } = useLang();
  const chatBubbleStyle = usePreferences((s) => s.chatBubbleStyle);
  const accent = usePreferences((s) => s.accent);
  const shape = BUBBLE_SHAPES[usePreferences((s) => s.bubbleShape)] ?? BUBBLE_SHAPES.soft;
  const BIG = shape.radius;
  const SMALL = shape.small;
  const accentSwatch = ACCENTS[accent]?.swatch ?? brand.violet;
  const bubbleTheme = getChatBubbleTheme(chatBubbleStyle, accentSwatch, c);
  const { message, mine, first, last } = row;
  const livePhoto = useResolvedAvatar(message.authorId, message.authorPhoto);
  const isStamp = isStampMessage(message.text);
  const stampId = isStamp ? getStampIdFromText(message.text) : undefined;
  const isImage = message.text.startsWith('image:');
  const imageUrl = isImage ? message.text.slice(6) : undefined;
  const isAudio = message.text.startsWith('audio:');
  const audioInfo = isAudio ? parseAudioMessage(message.text) : undefined;

  const corners = mine
    ? { borderTopLeftRadius: BIG, borderBottomLeftRadius: BIG, borderTopRightRadius: first ? BIG : SMALL, borderBottomRightRadius: last ? BIG : SMALL }
    : { borderTopRightRadius: BIG, borderBottomRightRadius: BIG, borderTopLeftRadius: first ? BIG : SMALL, borderBottomLeftRadius: last ? BIG : SMALL };

  const audioColor = mine ? bubbleTheme.textColor : c.label;
  const audioContent = audioInfo ? (
    <>
      <View style={[styles.audioPlayBtn, { backgroundColor: mine ? 'rgba(255,255,255,0.2)' : c.fill }]}>
        {isPlayingAudio ? (
          <Pause size={13} color={audioColor} fill={audioColor} />
        ) : (
          <Play size={13} color={audioColor} fill={audioColor} />
        )}
      </View>
      <View style={styles.audioWaveform}>
        <View style={[styles.audioBar, { height: 8, backgroundColor: audioColor }]} />
        <View style={[styles.audioBar, { height: 16, backgroundColor: audioColor }]} />
        <View style={[styles.audioBar, { height: 12, backgroundColor: audioColor }]} />
        <View style={[styles.audioBar, { height: 20, backgroundColor: audioColor }]} />
        <View style={[styles.audioBar, { height: 14, backgroundColor: audioColor }]} />
        <View style={[styles.audioBar, { height: 9, backgroundColor: audioColor }]} />
      </View>
      <Txt variant="caption" color={mine ? bubbleTheme.subtleTextColor : c.secondary} style={styles.audioDuration}>
        {audioInfo.duration}
      </Txt>
    </>
  ) : null;

  const text = (
    <Txt variant="callout" color={mine ? bubbleTheme.textColor : c.label}>
      {message.text}
    </Txt>
  );

  const holdProps = useHoldMenuProps(() => onLongPress(row), 280);
  const webMenuProp =
    'onContextMenu' in holdProps && holdProps.onContextMenu
      ? ({ onContextMenu: holdProps.onContextMenu } as Record<string, unknown>)
      : undefined;

  return (
    <Animated.View entering={fresh ? FadeInDown.springify().damping(18) : undefined} style={[styles.container, { marginTop: first ? space.sm : 2 }]}>
      {!mine && first ? (
        <Txt variant="caption" color={c.secondary} style={styles.name} numberOfLines={1}>
          {message.authorName}
        </Txt>
      ) : null}
      {/* La foto se alinea con la última burbuja del grupo, como en iMessage. */}
      <View style={[styles.row, mine && styles.rowMine]}>
        {!mine ? <View style={styles.avatarSlot}>{last ? <Avatar name={message.authorName} uri={livePhoto} size={AVATAR} /> : null}</View> : null}
        <Pressable
          onLongPress={holdProps.onLongPress}
          delayLongPress={holdProps.delayLongPress}
          onPress={
            failed
              ? () => onRetry(row)
              : isAudio
                ? () => onToggleAudio?.(message.id, audioInfo?.url)
                : undefined
          }
          accessibilityRole={isAudio ? 'button' : 'text'}
          accessibilityLabel={`${message.authorName}: ${message.text}`}
          {...webMenuProp}
          style={({ pressed }) => [styles.column, WEB_NO_SELECT_STYLE, { opacity: pressed || message.pending || failed ? 0.6 : 1 }]}>
          {isStamp && stampId ? (
            <View style={styles.stampBubble}>
              <StampView stampId={stampId} size="medium" />
            </View>
          ) : isImage && imageUrl ? (
            <View style={[styles.imageWrapper, corners]}>
              <Image source={{ uri: imageUrl }} style={styles.imageContent} contentFit="cover" transition={200} />
            </View>
          ) : isAudio && audioInfo ? (
            mine && bubbleTheme.gradientColors ? (
              <LinearGradient colors={[...bubbleTheme.gradientColors]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.audioBubble, corners]}>
                {audioContent}
              </LinearGradient>
            ) : (
              <View style={[styles.audioBubble, corners, mine ? bubbleTheme.bubbleStyle : { backgroundColor: c.bubble }]}>
                {audioContent}
              </View>
            )
          ) : mine ? (
            bubbleTheme.gradientColors ? (
              <LinearGradient colors={[...bubbleTheme.gradientColors]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.bubble, corners]}>
                {text}
              </LinearGradient>
            ) : (
              <View style={[styles.bubble, corners, bubbleTheme.bubbleStyle]}>
                {text}
              </View>
            )
          ) : (
            <View style={[styles.bubble, corners, { backgroundColor: c.bubble }]}>{text}</View>
          )}
        </Pressable>
      </View>
      {last || failed ? (
        <View style={[styles.meta, mine ? styles.metaMine : styles.metaTheirs]}>
          {message.pending ? <Clock3 size={11} color={c.tertiary} /> : null}
          <Txt variant="caption" color={failed ? c.danger : c.tertiary}>
            {failed ? t.chat.failed : clock(message.createdAt)}
          </Txt>
        </View>
      ) : null}
    </Animated.View>
  );
});

ChatBubble.displayName = 'ChatBubble';

/** Separador de día: "Hoy", "Ayer" o la fecha. */
export const DaySeparator = ({ at }: { at: number }) => {
  const c = usePalette();
  const { t } = useLang();
  return (
    <View style={styles.day}>
      <Txt variant="caption" color={c.secondary}>
        {chatDay(t.time, at)}
      </Txt>
    </View>
  );
};

const AVATAR = 28;

const styles = StyleSheet.create({
  container: { paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  rowMine: { justifyContent: 'flex-end' },
  avatarSlot: { width: AVATAR },
  column: { maxWidth: '78%' },
  name: { marginLeft: AVATAR + space.sm + space.md, marginBottom: 2 },
  bubble: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.lg, borderCurve: 'continuous' },
  stampBubble: { padding: 2, backgroundColor: 'transparent' },
  imageWrapper: { width: 210, height: 210, overflow: 'hidden' },
  imageContent: { width: '100%', height: '100%' },
  audioBubble: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: 12, paddingVertical: 10 },
  audioPlayBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  audioWaveform: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 4 },
  audioBar: { width: 3, borderRadius: 1.5 },
  audioDuration: { marginLeft: 2, fontSize: 11 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  metaMine: { alignSelf: 'flex-end', marginRight: 6 },
  metaTheirs: { marginLeft: AVATAR + space.sm + 6 },
  day: { alignItems: 'center', paddingVertical: space.md },
});
