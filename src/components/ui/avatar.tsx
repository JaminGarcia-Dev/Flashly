import { Image, type ImageStyle } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, Text, View, type StyleProp } from 'react-native';

import type { PhotoSource } from '@/domain/moment';
import { AVATAR_FRAMES, type AvatarFrameId } from '@/domain/personalization';
import { gradient, useFontFaces, usePalette } from '@/constants/theme';

type AvatarProps = {
  name: string;
  /** Foto de perfil en la nube. */
  uri?: string;
  /** Foto empaquetada (modo demostración). */
  source?: PhotoSource;
  size?: number;
  /** Anillo con el degradado de la marca (por ejemplo, tu propio perfil). */
  ring?: boolean;
  /** Marco personalizado elegido por el usuario. */
  frame?: AvatarFrameId;
};

const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '?';

/** Detecta si la URL o data URI corresponde a un GIF animado para preservar su reproducción en web y móvil. */
export const isAnimatedGifUri = (uri?: string): boolean =>
  Boolean(uri && (/^data:image\/gif/i.test(uri) || /\.gif(\?|#|$)/i.test(uri)));

type AvatarMediaProps = {
  uri?: string;
  source?: PhotoSource;
  style: StyleProp<ImageStyle>;
  borderRadius?: number;
  accessibilityLabel: string;
};

/**
 * Renderiza la imagen del avatar asegurando reproducción fluida de GIFs:
 * en web evita la capa AnimationManager/lazy-loading de expo-image y usa un <img> directo.
 */
export const AvatarMedia = ({
  uri,
  source,
  style,
  borderRadius,
  accessibilityLabel,
}: AvatarMediaProps) => {
  const animatedGif = isAnimatedGifUri(uri);
  if (Platform.OS === 'web' && animatedGif && uri) {
    return (
      <View style={[style, { overflow: 'hidden' }]} accessible accessibilityLabel={accessibilityLabel}>
        {React.createElement('img', {
          src: uri,
          alt: accessibilityLabel,
          loading: 'eager',
          decoding: 'async',
          draggable: false,
          style: {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            ...(borderRadius != null ? { borderRadius } : {}),
          },
        })}
      </View>
    );
  }
  const image = uri ? { uri } : source;
  return (
    <Image
      source={image}
      style={style}
      contentFit="cover"
      transition={animatedGif ? 0 : 200}
      autoplay={animatedGif ? true : undefined}
      cachePolicy={animatedGif ? 'memory-disk' : undefined}
      recyclingKey={animatedGif ? uri : undefined}
      accessibilityIgnoresInvertColors
      accessibilityLabel={accessibilityLabel}
    />
  );
};

export const Avatar = ({ name, uri, source, size = 40, ring, frame }: AvatarProps) => {
  const c = usePalette();
  const faces = useFontFaces();
  const hasImage = Boolean(uri || source);
  const circle = { width: size, height: size, borderRadius: size / 2 };

  const content = hasImage ? (
    <AvatarMedia
      uri={uri}
      source={source}
      style={circle}
      borderRadius={size / 2}
      accessibilityLabel={`Foto de perfil de ${name || 'usuario'}`}
    />
  ) : (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[circle, { alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel={`Avatar de ${name || 'usuario'}`}>
      <Text style={{ color: '#FFFFFF', fontFamily: faces.semibold, fontSize: size * 0.38, lineHeight: size * 0.46 }}>{initialsOf(name)}</Text>
    </LinearGradient>
  );

  const showRing = ring || Boolean(frame && frame !== 'default');
  if (!showRing) return content;
  const ringColors = frame && AVATAR_FRAMES[frame] ? AVATAR_FRAMES[frame].colors : gradient;
  const ringWidth = Math.max(2, size * 0.04);
  return (
    <LinearGradient colors={ringColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: ringWidth, borderRadius: size }}>
      <View style={{ padding: ringWidth, borderRadius: size, backgroundColor: c.background }}>{content}</View>
    </LinearGradient>
  );
};
