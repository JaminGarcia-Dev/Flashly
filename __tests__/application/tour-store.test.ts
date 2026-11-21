const mockBacking = new Map<string, unknown>();

jest.mock('@/infrastructure/container', () => ({
  services: {
    store: {
      get: jest.fn(async <T,>(key: string, fallback: T) => (mockBacking.has(key) ? (mockBacking.get(key) as T) : fallback)),
      set: jest.fn(async (key: string, value: unknown) => {
        mockBacking.set(key, value);
      }),
      remove: jest.fn(async (key: string) => {
        mockBacking.delete(key);
      }),
    },
  },
}));

import { useTour } from '@/application/tour-store';

beforeEach(() => {
  mockBacking.clear();
  useTour.getState().resetMemory();
});

describe('Guía interactiva dentro de la app (useTour)', () => {
  it('muestra el recorrido automáticamente a cuentas nuevas y recuerda cuando se completa o salta', async () => {
    await useTour.getState().hydrateForUser('u1');
    expect(useTour.getState().visible).toBe(true);
    expect(useTour.getState().step).toBe(0);

    await useTour.getState().next(4, 'u1');
    expect(useTour.getState().step).toBe(1);
    useTour.getState().prev();
    expect(useTour.getState().step).toBe(0);

    await useTour.getState().finish('u1');
    expect(useTour.getState().visible).toBe(false);

    useTour.getState().resetMemory();
    await useTour.getState().hydrateForUser('u1');
    expect(useTour.getState().visible).toBe(false);
  });

  it('permite volver a abrir la guía desde ajustes con replay()', async () => {
    await useTour.getState().finish('u1');
    expect(useTour.getState().visible).toBe(false);

    useTour.getState().replay();
    expect(useTour.getState().visible).toBe(true);
    expect(useTour.getState().step).toBe(0);
  });
});
