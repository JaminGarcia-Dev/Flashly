const mockBacking = new Map<string, unknown>();
const mockGetPublishedDays = jest.fn(async () => ['2026-11-18']);
const mockUpdateProfile = jest.fn(async () => undefined);
const mockSaveNotificationPrefs = jest.fn(async () => undefined);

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
    moments: {
      getPublishedDays: (...args: unknown[]) => (mockGetPublishedDays as (...a: unknown[]) => Promise<string[]>)(...args),
    },
    auth: {
      updateProfile: (...args: unknown[]) => (mockUpdateProfile as (...a: unknown[]) => Promise<void>)(...args),
      saveNotificationPrefs: (...args: unknown[]) => (mockSaveNotificationPrefs as (...a: unknown[]) => Promise<void>)(...args),
    },
  },
}));

import { usePreferences } from '@/application/preferences-store';
import { useStreak } from '@/application/streak-store';
import { matchesPersistedDirectMessage, mergeDirectMessages, type DirectMessage } from '@/domain/direct-message';

const msg = (id: string, createdAt: number, overrides: Partial<DirectMessage> = {}): DirectMessage => ({
  id,
  senderId: 'u1',
  receiverId: 'u2',
  text: `texto-${id}`,
  mediaType: 'text',
  createdAt,
  status: 'sent',
  ...overrides,
});

describe('mergeDirectMessages (A1 / A5)', () => {
  it('combina historial, servidor y pendientes en orden cronológico sin duplicar IDs', () => {
    const older = [msg('m1', 100), msg('m2', 200)];
    const server = [msg('m2', 200, { text: 'confirmado' }), msg('m3', 300)];
    const pending = [
      msg('m3', 300, { status: 'sending', text: 'local' }),
      msg('m4', 400, { status: 'failed', text: 'reintentar' }),
    ];

    const result = mergeDirectMessages(older, server, pending);
    expect(result.map((m) => m.id)).toEqual(['m1', 'm2', 'm3', 'm4']);
    expect(result.find((m) => m.id === 'm3')?.status).toBe('sent');
    expect(result.find((m) => m.id === 'm4')?.status).toBe('failed');
  });

  it('filtra los mensajes ocultados localmente', () => {
    const result = mergeDirectMessages([], [msg('m1', 100), msg('m2', 200)], [], ['m1']);
    expect(result.map((m) => m.id)).toEqual(['m2']);
  });

  it('reconoce mensajes ya persistidos en servidor para reconciliar reintentos idempotentes', () => {
    const expected = msg('m9', 900, { text: 'Hola tarde' });
    expect(
      matchesPersistedDirectMessage(
        {
          senderId: 'u1',
          receiverId: 'u2',
          mediaType: 'text',
          text: 'Hola tarde',
          mediaUrl: null,
        },
        expected,
      ),
    ).toBe(true);

    expect(
      matchesPersistedDirectMessage(
        {
          senderId: 'u1',
          receiverId: 'u2',
          mediaType: 'text',
          text: 'Otro texto',
          mediaUrl: null,
        },
        expected,
      ),
    ).toBe(false);
    expect(matchesPersistedDirectMessage(null, expected)).toBe(false);
  });
});

describe('sincronización remota de preferencias de notificación', () => {
  beforeEach(() => {
    mockBacking.clear();
    mockSaveNotificationPrefs.mockClear();
  });

  it('guarda localmente y sincroniza notificationPrefs al documento privado del usuario', () => {
    usePreferences.getState().setNotificationPref('hidePreview', true);
    expect(usePreferences.getState().notificationPrefs.hidePreview).toBe(true);
    expect(mockSaveNotificationPrefs).toHaveBeenCalledTimes(1);
    expect(mockSaveNotificationPrefs).toHaveBeenCalledWith(
      expect.objectContaining({ dms: true, campusChat: true, community: true, hidePreview: true }),
    );
  });
});

describe('useStreak optimización de lecturas (R3)', () => {
  beforeEach(() => {
    mockBacking.clear();
    mockGetPublishedDays.mockClear();
    mockUpdateProfile.mockClear();
    useStreak.getState().reset();
  });

  it('omite el backfill de 30 lecturas cuando el perfil ya tiene publishedDays', async () => {
    await useStreak.getState().hydrate('u-fast', ['2026-11-19', '2026-11-20']);
    expect(mockGetPublishedDays).not.toHaveBeenCalled();
    expect(useStreak.getState().days).toEqual(['2026-11-19', '2026-11-20']);
  });

  it('ejecuta el backfill una sola vez para cuentas nuevas sin días y lo recuerda en almacenamiento', async () => {
    await useStreak.getState().hydrate('u-legacy', []);
    expect(mockGetPublishedDays).toHaveBeenCalledTimes(1);
    expect(useStreak.getState().days).toEqual(['2026-11-18']);

    // Al reiniciar memoria (nueva sesión), ya no vuelve a hacer las 30 lecturas
    useStreak.getState().reset();
    await useStreak.getState().hydrate('u-legacy', []);
    expect(mockGetPublishedDays).toHaveBeenCalledTimes(1);
  });
});
