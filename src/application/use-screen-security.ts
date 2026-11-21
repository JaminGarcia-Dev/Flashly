import * as ScreenCapture from 'expo-screen-capture';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { toast } from './toast-store';

const PRIVACY_MSG = 'Por privacidad de tus compañeros, las capturas de pantalla están protegidas en Flashly.';

/**
 * Hook de Seguridad y Privacidad: Bloqueo de Captura y Grabación de Pantalla.
 * En Android/iOS bloquea capturas a nivel de sistema (FLAG_SECURE / ScreenCapture);
 * en Web bloquea impresión, menú contextual, atajos de guardado/PrintScreen y difumina contenido al perder foco.
 */
export const useScreenSecurity = (enabled = true) => {
  useEffect(() => {
    if (!enabled) return;

    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      const rootEl = () => document.getElementById('root');
      const setBlur = (obscure: boolean) => {
        const el = rootEl();
        if (!el) return;
        el.style.transition = 'filter 140ms ease';
        el.style.filter = obscure ? 'blur(24px)' : '';
      };

      const onVisibilityChange = () => setBlur(document.visibilityState === 'hidden');
      const onBlur = () => setBlur(true);
      const onFocus = () => setBlur(false);
      const onPageShow = () => {
        if (document.visibilityState !== 'hidden') setBlur(false);
      };

      const onContextMenu = (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return;
        e.preventDefault();
      };

      const onKeyDown = (e: KeyboardEvent) => {
        const key = e.key.toLowerCase();
        const mod = e.ctrlKey || e.metaKey;
        if (key === 'printscreen' || (mod && (key === 'p' || key === 's'))) {
          e.preventDefault();
          toast.info(PRIVACY_MSG);
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        if (e.key.toLowerCase() === 'printscreen') {
          toast.info(PRIVACY_MSG);
          if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText('').catch(() => undefined);
          }
        }
      };

      document.addEventListener('visibilitychange', onVisibilityChange);
      document.addEventListener('contextmenu', onContextMenu);
      window.addEventListener('blur', onBlur);
      window.addEventListener('focus', onFocus);
      window.addEventListener('pageshow', onPageShow);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      return () => {
        setBlur(false);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        document.removeEventListener('contextmenu', onContextMenu);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('focus', onFocus);
        window.removeEventListener('pageshow', onPageShow);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }

    let active = true;
    let sub: ScreenCapture.Subscription | null = null;

    ScreenCapture.isAvailableAsync()
      .then((available) => {
        if (!active || !available) return;
        ScreenCapture.preventScreenCaptureAsync('flashly-moments-shield');
        sub = ScreenCapture.addScreenshotListener(() => {
          toast.info(PRIVACY_MSG);
        });
      })
      .catch(() => {});

    return () => {
      active = false;
      sub?.remove();
      ScreenCapture.allowScreenCaptureAsync('flashly-moments-shield').catch(() => {});
    };
  }, [enabled]);
};
