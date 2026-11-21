import {
  WEB_FLASH_TIMING,
  runWithWebFlash,
  type WebScreenFlashPhase,
} from '@/components/capture/web-flash';

describe('runWithWebFlash', () => {
  it('captura directo sin activar flash ni esperas cuando está apagado', async () => {
    const phases: WebScreenFlashPhase[] = [];
    const setHardwareTorch = jest.fn(async () => true);
    const wait = jest.fn(async () => undefined);
    const capture = jest.fn(async () => 'shot-1');

    const result = await runWithWebFlash({
      enabled: false,
      facing: 'back',
      onScreenFlashPhase: (p) => phases.push(p),
      capture,
      deps: { setHardwareTorch, wait },
    });

    expect(result).toBe('shot-1');
    expect(setHardwareTorch).not.toHaveBeenCalled();
    expect(wait).not.toHaveBeenCalled();
    expect(phases).toEqual([]);
  });

  it('usa pre-flash LED, espera cuadros de video y sostiene post-captura en cámara trasera con torch', async () => {
    const timeline: string[] = [];
    const phases: WebScreenFlashPhase[] = [];

    const result = await runWithWebFlash({
      enabled: true,
      facing: 'back',
      onScreenFlashPhase: (p) => phases.push(p),
      onCapturePulse: () => timeline.push('pulse'),
      capture: async () => {
        timeline.push('capture');
        return 'back-shot';
      },
      deps: {
        setHardwareTorch: async (enabled) => {
          timeline.push(`torch:${enabled}`);
          return true;
        },
        wait: async (ms) => {
          timeline.push(`wait:${ms}`);
        },
        waitForPaint: async () => {
          timeline.push('paint');
        },
        waitForVideoFrames: async (frames, timeoutMs) => {
          timeline.push(`video:${frames}:${timeoutMs}`);
        },
      },
    });

    expect(result).toBe('back-shot');
    expect(phases).toEqual([]);
    expect(timeline).toEqual([
      'torch:true',
      `wait:${WEB_FLASH_TIMING.hardwareTorchPreFlashMs}`,
      `video:${WEB_FLASH_TIMING.videoFramesToSettle}:${WEB_FLASH_TIMING.videoFrameTimeoutMs}`,
      'pulse',
      'capture',
      `wait:${WEB_FLASH_TIMING.postCaptureHoldMs}`,
      'torch:false',
    ]);
  });

  it('usa screen flash con espera de pintado, pre-flash largo, sostén y fade-out en cámara frontal', async () => {
    const timeline: string[] = [];

    const result = await runWithWebFlash({
      enabled: true,
      facing: 'front',
      onScreenFlashPhase: (phase) => timeline.push(`screen:${phase}`),
      capture: async () => {
        timeline.push('capture');
        return 'front-shot';
      },
      deps: {
        setHardwareTorch: async (enabled) => {
          timeline.push(`torch:${enabled}`);
          return true;
        },
        wait: async (ms) => {
          timeline.push(`wait:${ms}`);
        },
        waitForPaint: async (frames) => {
          timeline.push(`paint:${frames}`);
        },
        waitForVideoFrames: async (frames, timeoutMs) => {
          timeline.push(`video:${frames}:${timeoutMs}`);
        },
      },
    });

    expect(result).toBe('front-shot');
    expect(timeline).toEqual([
      'screen:active',
      'paint:2',
      `wait:${WEB_FLASH_TIMING.screenFlashFrontPreFlashMs}`,
      `video:${WEB_FLASH_TIMING.videoFramesToSettle}:${WEB_FLASH_TIMING.videoFrameTimeoutMs}`,
      'capture',
      `wait:${WEB_FLASH_TIMING.postCaptureHoldMs}`,
      'screen:fading',
      `wait:${WEB_FLASH_TIMING.screenFlashFadeOutMs}`,
      'screen:off',
    ]);
  });

  it('usa respaldo visual moderado cuando cámara trasera no tiene torch', async () => {
    const timeline: string[] = [];

    await runWithWebFlash({
      enabled: true,
      facing: 'back',
      onScreenFlashPhase: (phase) => timeline.push(`screen:${phase}`),
      capture: async () => {
        timeline.push('capture');
        return 'fallback-shot';
      },
      deps: {
        setHardwareTorch: async () => false,
        wait: async (ms) => {
          timeline.push(`wait:${ms}`);
        },
        waitForPaint: async (frames) => {
          timeline.push(`paint:${frames}`);
        },
        waitForVideoFrames: async () => {
          timeline.push('video');
        },
      },
    });

    expect(timeline).toEqual([
      'screen:active',
      'paint:2',
      `wait:${WEB_FLASH_TIMING.screenFlashBackFallbackPreFlashMs}`,
      'video',
      'capture',
      `wait:${WEB_FLASH_TIMING.postCaptureHoldMs}`,
      'screen:fading',
      `wait:${WEB_FLASH_TIMING.screenFlashFadeOutMs}`,
      'screen:off',
    ]);
  });

  it('apaga torch y overlay en cleanup si capture falla', async () => {
    const torchCalls: boolean[] = [];
    const phases: WebScreenFlashPhase[] = [];

    await expect(
      runWithWebFlash({
        enabled: true,
        facing: 'back',
        onScreenFlashPhase: (p) => phases.push(p),
        capture: async () => {
          throw new Error('camera failure');
        },
        deps: {
          setHardwareTorch: async (enabled) => {
            torchCalls.push(enabled);
            return true;
          },
          wait: async () => undefined,
          waitForVideoFrames: async () => undefined,
        },
      }),
    ).rejects.toThrow('camera failure');

    expect(torchCalls).toEqual([true, false]);
    expect(phases).toEqual([]);
  });
});
