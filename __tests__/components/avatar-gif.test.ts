import React from 'react';
import { Platform, View } from 'react-native';

import { AvatarMedia, isAnimatedGifUri } from '@/components/ui/avatar';

jest.mock('@/constants/theme', () => ({
  gradient: ['#FF4D4D', '#FF8A00'],
  useFontFaces: () => ({ semibold: 'Inter_600SemiBold' }),
  usePalette: () => ({ background: '#000000' }),
}));

jest.mock('expo-image', () => ({
  Image: 'ExpoImage',
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

describe('AvatarMedia y soporte de GIF animado', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('detecta URLs .gif con query/hash y data URIs image/gif', () => {
    expect(isAnimatedGifUri('https://res.cloudinary.com/demo/image/upload/v1/flashly/avatars/u1/a.gif')).toBe(true);
    expect(isAnimatedGifUri('https://res.cloudinary.com/demo/image/upload/a.GIF?v=2#top')).toBe(true);
    expect(isAnimatedGifUri('data:image/gif;base64,R0lGODlh')).toBe(true);
    expect(isAnimatedGifUri('https://res.cloudinary.com/demo/image/upload/v1/photo.jpg')).toBe(false);
    expect(isAnimatedGifUri(undefined)).toBe(false);
  });

  it('en web renderiza un <img> nativo directo (sin expo-image AnimationManager) para GIFs animados', () => {
    Platform.OS = 'web';
    const gifUrl = 'https://res.cloudinary.com/hc1flzwl/image/upload/v1794769894/flashly/avatars/u1/test.gif';
    const tree = AvatarMedia({
      uri: gifUrl,
      style: { width: 84, height: 84, borderRadius: 42 },
      borderRadius: 42,
      accessibilityLabel: 'Foto de perfil de Ana',
    }) as React.ReactElement<{ children: React.ReactElement<Record<string, unknown>> }>;

    expect(tree.type).toBe(View);
    const img = tree.props.children;
    expect(img.type).toBe('img');
    expect(img.props.src).toBe(gifUrl);
    expect(img.props.loading).toBe('eager');
    expect(img.props.style).toEqual(
      expect.objectContaining({
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: 42,
      }),
    );
  });

  it('en móvil renderiza expo-image con autoplay y transition=0 para GIFs, y transition=200 para fotos fijas', () => {
    Platform.OS = 'android';
    const gifUrl = 'https://res.cloudinary.com/hc1flzwl/image/upload/v1/test.gif';
    const gifElement = AvatarMedia({
      uri: gifUrl,
      style: { width: 84, height: 84, borderRadius: 42 },
      accessibilityLabel: 'Foto GIF',
    }) as React.ReactElement<Record<string, unknown>>;

    expect(gifElement.type).toBe('ExpoImage');
    expect(gifElement.props.transition).toBe(0);
    expect(gifElement.props.autoplay).toBe(true);
    expect(gifElement.props.recyclingKey).toBe(gifUrl);

    const jpgElement = AvatarMedia({
      uri: 'https://res.cloudinary.com/hc1flzwl/image/upload/v1/photo.jpg',
      style: { width: 84, height: 84, borderRadius: 42 },
      accessibilityLabel: 'Foto JPG',
    }) as React.ReactElement<Record<string, unknown>>;

    expect(jpgElement.type).toBe('ExpoImage');
    expect(jpgElement.props.transition).toBe(200);
    expect(jpgElement.props.autoplay).toBeUndefined();
  });
});
