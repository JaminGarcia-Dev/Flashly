import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '@/constants/theme';

const readWebSafeArea = (): { top: number; bottom: number; isStandalone: boolean } => {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
    return { top: 0, bottom: 0, isStandalone: false };
  }
  const styles = getComputedStyle(document.documentElement);
  const top = parseFloat(styles.getPropertyValue('--sat')) || 0;
  const bottom = parseFloat(styles.getPropertyValue('--sab')) || 0;
  const nav = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) || Boolean(nav.standalone);
  return { top, bottom, isStandalone };
};

/**
 * Métricas adaptativas por tamaño de pantalla e insets reales de iPhone y Android
 * (PWA standalone/navegador y build nativo).
 */
export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isCompact = width < 380;
  const isShort = height < 700;
  const isIOS =
    Platform.OS === 'ios' ||
    (Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      /iPad|iPhone|iPod/.test(navigator.userAgent));
  const isAndroid = Platform.OS === 'android';
  const webSafe = readWebSafeArea();

  // En iPhone PWA (`black-translucent`), `useSafeAreaInsets().top` puede llegar en 0 en portales/modales:
  // leemos `--sat` (env(safe-area-inset-top)) o aplicamos resguardo para notch / Dynamic Island.
  const iosStandaloneFallback = isIOS && Platform.OS === 'web' && webSafe.isStandalone ? (height >= 740 ? 48 : 20) : 0;
  const safeTop = Math.max(insets.top, webSafe.top, iosStandaloneFallback);
  const safeBottom = Math.max(insets.bottom, webSafe.bottom);

  // Los modales nativos iOS `pageSheet` ya respetan el notch; en Android y Web/PWA son pantalla completa.
  const modalTopPadding =
    Platform.OS === 'ios'
      ? space.md
      : Math.max(safeTop, isAndroid ? 24 : 0, isIOS && Platform.OS === 'web' ? 16 : 0) + space.md;

  return {
    width,
    height,
    isCompact,
    isShort,
    isIOS,
    isAndroid,
    safeTop,
    safeBottom,
    modalTopPadding,
    horizontalPadding: isCompact ? space.md : space.xl,
    mediaAspectRatio: isShort ? 5 / 6 : 4 / 5,
    tabBarHeight: isCompact ? 58 : 64,
    tabBarInsetX: isCompact ? 14 : 20,
    tabBarBottom:
      safeBottom > 0
        ? safeBottom + (isIOS ? 4 : 8)
        : isAndroid
        ? 18
        : isIOS
        ? 16
        : 14,
    scrollBottomPadding: safeBottom + (isCompact ? 104 : 118),
  };
};
