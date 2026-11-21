import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ExternalLink, FileText, Film, Image as ImageIcon, Pause, Play, X } from 'lucide-react-native';
import React, { memo, useState } from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { usePreferences } from '@/application/preferences-store';
import { toast } from '@/application/toast-store';
import { useResponsive } from '@/application/use-responsive';
import { useHoldMenuProps } from '@/application/web-hold';
import { getChatBubbleTheme } from '@/components/appearance/surface-styles';
import { StampView } from '@/components/stamps/stamp-view';
import { IconButton, PressableScale, Txt } from '@/components/ui';
import { ACCENTS, brand, radius, space, system, usePalette } from '@/constants/theme';
import { isImageFileNameOrUrl, type DirectMessage } from '@/domain/direct-message';
import { BUBBLE_SHAPES } from '@/domain/personalization';
import { sanitizeExternalUrl } from '@/domain/url-security';

type DirectMessageBubbleProps = {
  item: DirectMessage;
  isMine: boolean;
  isPlayingAudio: boolean;
  onToggleAudio: (item: DirectMessage) => void;
  onLongPress: (item: DirectMessage) => void;
  onRetryFailed?: (item: DirectMessage) => void;
};

const WAVE_HEIGHTS = [8, 16, 12, 20, 14, 9];

const normalizeDisplayImageUrl = (url: string): string => {
  if (/^https:\/\/res\.cloudinary\.com\/.+\/image\/upload\/.+\.(heic|heif)(\?.*)?$/i.test(url)) {
    return url.replace('/image/upload/', '/image/upload/f_jpg,q_auto/');
  }
  return url;
};

const openAttachmentUrl = (url?: string) => {
  const safeUrl = sanitizeExternalUrl(url);
  if (!safeUrl) {
    toast.info('Archivo no disponible o enlace no seguro');
    return;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const opened = window.open(safeUrl, '_blank', 'noopener,noreferrer');
    if (opened) return;
  }
  Linking.openURL(safeUrl).catch(() => toast.error('No se pudo abrir el archivo'));
};

/** Renderiza una burbuja de mensaje directo (texto, stamp, foto, documento o nota de voz). */
export const DirectMessageBubble = memo(({
  item,
  isMine,
  isPlayingAudio,
  onToggleAudio,
  onLongPress,
  onRetryFailed,
}: DirectMessageBubbleProps) => {
  const c = usePalette();
  const { safeTop, safeBottom } = useResponsive();
  const chatBubbleStyle = usePreferences((s) => s.chatBubbleStyle);
  const bubbleShape = usePreferences((s) => s.bubbleShape);
  const accent = usePreferences((s) => s.accent);
  const shape = BUBBLE_SHAPES[bubbleShape] ?? BUBBLE_SHAPES.soft;
  const accentSwatch = ACCENTS[accent]?.swatch ?? brand.violet;
  const bubbleTheme = getChatBubbleTheme(chatBubbleStyle, accentSwatch, c);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const holdProps = useHoldMenuProps(() => onLongPress(item), 280);

  const isStamp = item.mediaType === 'stamp' || item.text?.startsWith('stamp:');
  const stampId = item.text?.replace('stamp:', '').trim();

  const failedBanner =
    isMine && item.status === 'failed' ? (
      <Pressable
        onPress={() => onRetryFailed?.(item)}
        accessibilityRole="button"
        accessibilityLabel="Reintentar envío de mensaje"
        style={{ alignSelf: 'flex-end', marginTop: 2, paddingHorizontal: 4 }}>
        <Txt variant="caption" color={system.red} style={{ fontWeight: '700', fontSize: 11 }}>
          No se pudo enviar · Toca para reintentar
        </Txt>
      </Pressable>
    ) : null;

  if (isStamp && stampId) {
    return (
      <View style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', marginVertical: 4 }}>
        <PressableScale {...holdProps}>
          <StampView stampId={stampId} size="medium" />
        </PressableScale>
        {failedBanner}
      </View>
    );
  }

  const isLegacyDocumentImage =
    item.mediaType === 'document' &&
    Boolean(item.mediaUrl) &&
    isImageFileNameOrUrl(item.fileName, item.mediaUrl) &&
    !imageError;

  if ((item.mediaType === 'image' || isLegacyDocumentImage) && item.mediaUrl && !imageError) {
    const displayUrl = normalizeDisplayImageUrl(item.mediaUrl);
    return (
      <>
        <PressableScale
          onPress={() => setPreviewOpen(true)}
          {...holdProps}
          style={[styles.mediaBubbleWrapper, isMine ? styles.myBubbleWrapper : styles.peerBubbleWrapper]}>
          <Image
            source={{ uri: displayUrl }}
            style={styles.bubblePhoto}
            contentFit="cover"
            transition={200}
            onError={() => setImageError(true)}
          />
        </PressableScale>

        <Modal
          visible={previewOpen}
          transparent
          animationType="fade"
          presentationStyle="overFullScreen"
          onRequestClose={() => setPreviewOpen(false)}>
          <View style={styles.lightboxBackdrop}>
            <View style={[styles.lightboxHeader, { paddingTop: safeTop + space.sm }]}>
              <IconButton
                icon={<ExternalLink size={20} color="#FFFFFF" />}
                label="Abrir imagen"
                variant="glass"
                size={40}
                onPress={() => openAttachmentUrl(displayUrl)}
              />
              <IconButton
                icon={<X size={22} color="#FFFFFF" />}
                label="Cerrar vista previa"
                variant="glass"
                size={40}
                onPress={() => setPreviewOpen(false)}
              />
            </View>
            <Pressable style={styles.lightboxBody} onPress={() => setPreviewOpen(false)}>
              <Image
                source={{ uri: displayUrl }}
                style={styles.lightboxImage}
                contentFit="contain"
              />
            </Pressable>
            <View style={{ paddingBottom: safeBottom + space.md, alignItems: 'center' }}>
              <Txt variant="caption" style={{ color: 'rgba(255,255,255,0.72)' }}>
                {item.fileName ?? 'Imagen compartida'}
              </Txt>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  if (item.mediaType === 'image' && imageError) {
    return (
      <PressableScale
        onPress={() => openAttachmentUrl(item.mediaUrl)}
        {...holdProps}
        style={[
          styles.bubble,
          { borderRadius: shape.radius },
          isMine
            ? [styles.myBubble, { borderBottomRightRadius: shape.small }, bubbleTheme.bubbleStyle]
            : [styles.peerBubble, { borderBottomLeftRadius: shape.small, backgroundColor: c.fill, borderColor: c.separator }],
        ]}>
        <View style={styles.docRow}>
          <View style={[styles.docIconCircle, { backgroundColor: isMine ? 'rgba(255,255,255,0.15)' : c.card }]}>
            <ImageIcon size={20} color={isMine ? bubbleTheme.textColor : c.tint} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Txt style={{ color: isMine ? bubbleTheme.textColor : c.label, fontWeight: '700', fontSize: 14 }}>
              No se pudo cargar la imagen
            </Txt>
            <Txt style={{ color: isMine ? bubbleTheme.subtleTextColor : c.secondary, fontSize: 12 }}>
              Toca para abrir en el navegador
            </Txt>
          </View>
        </View>
      </PressableScale>
    );
  }

  const primaryColor = isMine ? bubbleTheme.textColor : c.label;
  const mutedColor = isMine ? bubbleTheme.subtleTextColor : c.secondary;

  const bubbleContent =
    item.mediaType === 'text' ? (
      <View style={{ gap: 2 }}>
        <Txt
          style={{
            color: primaryColor,
            fontSize: 16,
            fontStyle: item.isDeleted ? 'italic' : 'normal',
            opacity: item.isDeleted ? 0.7 : 1,
          }}>
          {item.text}
        </Txt>
        {item.isEdited && !item.isDeleted ? (
          <Txt style={{ color: mutedColor, fontSize: 11, alignSelf: 'flex-end' }}>(editado)</Txt>
        ) : null}
      </View>
    ) : item.mediaType === 'audio' ? (
      <PressableScale onPress={() => onToggleAudio(item)} {...holdProps} style={styles.audioRow}>
        <View style={[styles.audioPlayCircle, { backgroundColor: isMine ? c.accentText : c.tint }]}>
          {isPlayingAudio ? (
            <Pause size={14} color="#000000" fill="#000000" />
          ) : (
            <Play size={14} color="#000000" fill="#000000" />
          )}
        </View>
        <View style={styles.audioWaves}>
          {WAVE_HEIGHTS.map((height, idx) => (
            <View key={idx} style={[styles.waveBar, { height, backgroundColor: primaryColor }]} />
          ))}
        </View>
        <Txt style={{ color: primaryColor, fontWeight: '700', fontSize: 13 }}>{item.mediaDurationSec ?? 8}s</Txt>
      </PressableScale>
    ) : item.mediaType === 'video' ? (
      <PressableScale
        onPress={() => openAttachmentUrl(item.mediaUrl)}
        {...holdProps}
        style={styles.docRow}>
        <View style={[styles.docIconCircle, { backgroundColor: isMine ? 'rgba(255,255,255,0.18)' : c.card }]}>
          <Film size={20} color={isMine ? primaryColor : c.tint} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Txt style={{ color: primaryColor, fontWeight: '700', fontSize: 14 }} numberOfLines={1}>
            Video compartido
          </Txt>
          <Txt style={{ color: mutedColor, fontSize: 12 }}>Toca para reproducir</Txt>
        </View>
      </PressableScale>
    ) : item.mediaType === 'document' ? (
      <PressableScale
        onPress={() => openAttachmentUrl(item.mediaUrl)}
        {...holdProps}
        style={styles.docRow}>
        <View style={[styles.docIconCircle, { backgroundColor: isMine ? 'rgba(255,255,255,0.15)' : c.card }]}>
          <FileText size={20} color={isMine ? primaryColor : c.tint} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Txt style={{ color: primaryColor, fontWeight: '700', fontSize: 14 }} numberOfLines={1}>
            {item.fileName ?? 'Documento'}
          </Txt>
          <Txt style={{ color: mutedColor, fontSize: 12 }}>
            {item.fileSizeMb ? `${item.fileSizeMb} MB · Toca para abrir` : 'Toca para abrir'}
          </Txt>
        </View>
      </PressableScale>
    ) : (
      <View style={styles.mediaFallbackRow}>
        <ImageIcon size={18} color={isMine ? c.accentText : c.tint} />
        <Txt style={{ color: primaryColor, fontWeight: '600' }}>Archivo multimedia</Txt>
      </View>
    );

  if (isMine && bubbleTheme.gradientColors) {
    return (
      <View style={{ alignSelf: 'flex-end', maxWidth: '82%' }}>
        <PressableScale {...holdProps} style={styles.myBubbleWrapper}>
          <LinearGradient
            colors={[...bubbleTheme.gradientColors]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, { borderRadius: shape.radius, borderBottomRightRadius: shape.small, maxWidth: '100%' }]}>
            {bubbleContent}
          </LinearGradient>
        </PressableScale>
        {failedBanner}
      </View>
    );
  }

  return (
    <View style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
      <PressableScale
        {...holdProps}
        style={[
          styles.bubble,
          { borderRadius: shape.radius, maxWidth: '100%' },
          isMine
            ? [styles.myBubble, { borderBottomRightRadius: shape.small }, bubbleTheme.bubbleStyle]
            : [styles.peerBubble, { borderBottomLeftRadius: shape.small, backgroundColor: c.fill, borderColor: c.separator }],
        ]}>
        {bubbleContent}
      </PressableScale>
      {failedBanner}
    </View>
  );
});

DirectMessageBubble.displayName = 'DirectMessageBubble';

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  myBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  peerBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  mediaBubbleWrapper: {
    maxWidth: '75%',
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  myBubbleWrapper: {
    alignSelf: 'flex-end',
  },
  peerBubbleWrapper: {
    alignSelf: 'flex-start',
  },
  bubblePhoto: {
    width: 220,
    height: 220,
    borderRadius: radius.lg,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 2,
  },
  audioPlayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioWaves: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 4,
  },
  waveBar: {
    width: 3,
    borderRadius: 1.5,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 2,
  },
  docIconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaFallbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.94)',
    justifyContent: 'space-between',
  },
  lightboxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.md,
  },
  lightboxBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.sm,
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
});
