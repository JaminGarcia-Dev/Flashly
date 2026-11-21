import { Platform } from 'react-native';

export const WEB_FLASH_TIMING = {
  /** Tiempo para que el LED trasero ilumine y la cámara ajuste auto-exposición/enfoque antes de capturar. */
  hardwareTorchPreFlashMs: 650,
  /** Tiempo de iluminación en pantalla para selfie frontal antes de capturar. */
  screenFlashFrontPreFlashMs: 650,
  /** Tiempo de iluminación visual cuando la cámara trasera no soporta torch por hardware (ej. iOS Safari). */
  screenFlashBackFallbackPreFlashMs: 320,
  /** Cuadros nuevos de video a esperar tras el pre-flash para no capturar un frame previo al destello. */
  videoFramesToSettle: 2,
  /** Límite máximo de espera por nuevos cuadros de video en dispositivos con stream lento. */
  videoFrameTimeoutMs: 220,
  /** Breve pausa post-captura manteniendo el destello encendido como una cámara real. */
  postCaptureHoldMs: 180,
  /** Duración del desvanecimiento de salida del flash en pantalla antes de cambiar de cámara. */
  screenFlashFadeOutMs: 180,
} as const;

export type WebScreenFlashPhase = 'off' | 'active' | 'fading';

export interface WebFlashDeps {
  setHardwareTorch?: (enabled: boolean) => Promise<boolean>;
  wait?: (ms: number) => Promise<void>;
  waitForPaint?: (frames?: number) => Promise<void>;
  waitForVideoFrames?: (frames?: number, timeoutMs?: number) => Promise<void>;
}

const defaultWait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const defaultWaitForPaint = (frames = 2) =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(resolve, 16 * frames);
      return;
    }
    let remaining = Math.max(1, frames);
    const tick = () => {
      remaining -= 1;
      if (remaining <= 0) {
        resolve();
      } else {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  });

type VideoWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

const findLiveVideoElement = (): VideoWithFrameCallback | null => {
  if (typeof document === 'undefined') return null;
  const videos = document.querySelectorAll('video');
  for (const video of videos) {
    const stream = video.srcObject;
    if (!stream || typeof (stream as MediaStream).getVideoTracks !== 'function') continue;
    const hasLiveTrack = (stream as MediaStream).getVideoTracks().some((t) => t.readyState === 'live');
    if (hasLiveTrack && video.readyState >= 2) {
      return video as VideoWithFrameCallback;
    }
  }
  return null;
};

/** Espera a que el elemento `<video>` decodifique nuevos cuadros tras encender la luz del flash. */
export const waitForFreshVideoFrames = (
  frames: number = WEB_FLASH_TIMING.videoFramesToSettle,
  timeoutMs: number = WEB_FLASH_TIMING.videoFrameTimeoutMs,
): Promise<void> => {
  const video = findLiveVideoElement();
  if (!video || typeof video.requestVideoFrameCallback !== 'function') {
    return defaultWaitForPaint(frames);
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    let remaining = Math.max(1, frames);
    let callbackId: number | undefined;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (callbackId !== undefined) {
        video.cancelVideoFrameCallback?.(callbackId);
      }
      resolve();
    }, timeoutMs);

    const onFrame = () => {
      if (settled) return;
      remaining -= 1;
      if (remaining <= 0) {
        settled = true;
        clearTimeout(timer);
        resolve();
      } else {
        callbackId = video.requestVideoFrameCallback?.(onFrame);
      }
    };

    callbackId = video.requestVideoFrameCallback(onFrame);
  });
};

/** Activa o apaga la linterna LED real en navegadores compatibles (ej. Chrome Android); devuelve false si no hay soporte. */
export const setWebHardwareTorch = async (enabled: boolean): Promise<boolean> => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return false;
  const videos = document.querySelectorAll('video');
  for (const video of videos) {
    const stream = video.srcObject;
    if (!stream || typeof (stream as MediaStream).getVideoTracks !== 'function') continue;
    for (const track of (stream as MediaStream).getVideoTracks()) {
      if (track.readyState !== 'live') continue;
      const caps = track.getCapabilities?.() as { torch?: boolean } | undefined;
      if (!caps?.torch) continue;
      try {
        await track.applyConstraints({ advanced: [{ torch: enabled } as MediaTrackConstraintSet] });
        return true;
      } catch {
        // El navegador o cámara actual rechazó el constraint de torch: se usará flash en pantalla.
      }
    }
  }
  return false;
};

export interface RunWithWebFlashParams<T> {
  enabled: boolean;
  facing: 'front' | 'back';
  onScreenFlashPhase: (phase: WebScreenFlashPhase) => void;
  onCapturePulse?: () => void;
  capture: () => Promise<T>;
  deps?: WebFlashDeps;
}

/**
 * Ejecuta una captura en PWA/web con tiempos realistas de cámara:
 * pre-flash para estabilizar exposición, espera de cuadros frescos, captura,
 * breve sostén tras el disparo y apagado/desvanecimiento antes de cambiar de vista.
 */
export async function runWithWebFlash<T>({
  enabled,
  facing,
  onScreenFlashPhase,
  onCapturePulse,
  capture,
  deps,
}: RunWithWebFlashParams<T>): Promise<T> {
  if (!enabled) {
    return capture();
  }

  const setTorch = deps?.setHardwareTorch ?? setWebHardwareTorch;
  const wait = deps?.wait ?? defaultWait;
  const waitForPaint = deps?.waitForPaint ?? defaultWaitForPaint;
  const waitForVideoFrames = deps?.waitForVideoFrames ?? waitForFreshVideoFrames;

  let usedTorch = false;
  let usedScreenFlash = false;

  try {
    usedTorch = facing === 'back' ? await setTorch(true) : false;

    if (usedTorch) {
      await wait(WEB_FLASH_TIMING.hardwareTorchPreFlashMs);
      await waitForVideoFrames(
        WEB_FLASH_TIMING.videoFramesToSettle,
        WEB_FLASH_TIMING.videoFrameTimeoutMs,
      );
      onCapturePulse?.();
      const result = await capture();
      await wait(WEB_FLASH_TIMING.postCaptureHoldMs);
      await setTorch(false).catch(() => false);
      usedTorch = false;
      return result;
    }

    usedScreenFlash = true;
    onScreenFlashPhase('active');
    await waitForPaint(2);
    const settleMs =
      facing === 'front'
        ? WEB_FLASH_TIMING.screenFlashFrontPreFlashMs
        : WEB_FLASH_TIMING.screenFlashBackFallbackPreFlashMs;
    await wait(settleMs);
    await waitForVideoFrames(
      WEB_FLASH_TIMING.videoFramesToSettle,
      WEB_FLASH_TIMING.videoFrameTimeoutMs,
    );
    const result = await capture();
    await wait(WEB_FLASH_TIMING.postCaptureHoldMs);
    onScreenFlashPhase('fading');
    await wait(WEB_FLASH_TIMING.screenFlashFadeOutMs);
    onScreenFlashPhase('off');
    usedScreenFlash = false;
    return result;
  } finally {
    if (usedTorch) {
      void setTorch(false).catch(() => false);
    }
    if (usedScreenFlash) {
      onScreenFlashPhase('off');
    }
  }
}
