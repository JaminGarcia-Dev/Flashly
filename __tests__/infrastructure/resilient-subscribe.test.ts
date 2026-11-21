import { AppState } from 'react-native';

import { createResilientSubscription } from '@/infrastructure/resilient-subscribe';

describe('createResilientSubscription', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('reintenta con espera creciente cuando ocurre un error y reinicia al recuperar salud', () => {
    const callbacksList: Array<{ onHealthy: () => void; onError: () => void }> = [];
    const stops: jest.Mock[] = [];

    const unsubscribe = createResilientSubscription(
      (callbacks) => {
        callbacksList.push(callbacks);
        const stop = jest.fn();
        stops.push(stop);
        return stop;
      },
      { initialDelayMs: 1000, maxDelayMs: 4000 },
    );

    expect(callbacksList).toHaveLength(1);

    // Primer fallo -> reintenta a 1000ms
    callbacksList[0].onError();
    expect(stops[0]).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(999);
    expect(callbacksList).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(callbacksList).toHaveLength(2);

    // Segundo fallo consecutivo -> reintenta a 2000ms
    callbacksList[1].onError();
    jest.advanceTimersByTime(1999);
    expect(callbacksList).toHaveLength(2);
    jest.advanceTimersByTime(1);
    expect(callbacksList).toHaveLength(3);

    // Al responder sano y volver a fallar, regresa a 1000ms
    callbacksList[2].onHealthy();
    callbacksList[2].onError();
    jest.advanceTimersByTime(1000);
    expect(callbacksList).toHaveLength(4);

    unsubscribe();
    expect(stops[3]).toHaveBeenCalledTimes(1);
  });

  it('reconecta de inmediato si la app vuelve a estado active tras un error', () => {
    let appStateHandler: ((state: string) => void) | undefined;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      appStateHandler = handler as (state: string) => void;
      return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
    });

    const callbacksList: Array<{ onHealthy: () => void; onError: () => void }> = [];
    const unsubscribe = createResilientSubscription(
      (callbacks) => {
        callbacksList.push(callbacks);
        return jest.fn();
      },
      { initialDelayMs: 5000, maxDelayMs: 30_000 },
    );

    callbacksList[0].onError();
    expect(callbacksList).toHaveLength(1);

    // Sin esperar los 5000ms, al volver a primer plano despierta de inmediato
    appStateHandler?.('active');
    expect(callbacksList).toHaveLength(2);

    unsubscribe();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
