import { AppState, Platform } from 'react-native';

import type { Unsubscribe } from '@/domain/ports';

const INITIAL_RETRY_MS = 1500;
const MAX_RETRY_MS = 30_000;

export type ResilientConnect = (callbacks: {
  onHealthy: () => void;
  onError: () => void;
}) => Unsubscribe;

/**
 * Mantiene viva una suscripción en tiempo real ante cortes de red o suspensión en iOS PWA:
 * reintenta con espera creciente si falla y vuelve a conectar de inmediato al regresar al primer plano.
 */
export const createResilientSubscription = (
  connect: ResilientConnect,
  options?: { initialDelayMs?: number; maxDelayMs?: number },
): Unsubscribe => {
  const initialDelayMs = options?.initialDelayMs ?? INITIAL_RETRY_MS;
  const maxDelayMs = options?.maxDelayMs ?? MAX_RETRY_MS;

  let active = true;
  let stopCurrent: Unsubscribe | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let delay = initialDelayMs;
  let needsReconnect = false;

  const clearRetry = () => {
    if (retryTimer !== undefined) {
      clearTimeout(retryTimer);
      retryTimer = undefined;
    }
  };

  const open = () => {
    if (!active) return;
    clearRetry();
    stopCurrent?.();
    stopCurrent = null;
    needsReconnect = false;

    let currentStopped = false;
    const stop = connect({
      onHealthy: () => {
        if (!active || currentStopped) return;
        delay = initialDelayMs;
        needsReconnect = false;
        clearRetry();
      },
      onError: () => {
        if (!active || currentStopped) return;
        currentStopped = true;
        needsReconnect = true;
        stopCurrent = null;
        try {
          stop();
        } catch {
          // ignore cleanup failure
        }
        clearRetry();
        const waitMs = delay;
        delay = Math.min(delay * 2, maxDelayMs);
        retryTimer = setTimeout(() => {
          retryTimer = undefined;
          if (active) open();
        }, waitMs);
      },
    });
    if (!currentStopped) {
      stopCurrent = () => {
        currentStopped = true;
        stop();
      };
    }
  };

  const wakeIfNeeded = () => {
    if (!active || !needsReconnect) return;
    delay = initialDelayMs;
    open();
  };

  open();

  const appStateSub = AppState.addEventListener('change', (state) => {
    if (state === 'active') wakeIfNeeded();
  });

  let removeWebListeners: (() => void) | undefined;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
    const onVisible = () => {
      if (document.visibilityState === 'visible') wakeIfNeeded();
    };
    const onWake = () => wakeIfNeeded();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onWake);
    window.addEventListener('pageshow', onWake);
    removeWebListeners = () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onWake);
      window.removeEventListener('pageshow', onWake);
    };
  }

  return () => {
    active = false;
    clearRetry();
    stopCurrent?.();
    stopCurrent = null;
    appStateSub.remove();
    removeWebListeners?.();
  };
};
