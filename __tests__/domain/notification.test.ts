import { matchCareerFromGroup } from '@/domain/academic-support';
import { countUnread } from '@/domain/chat-message';
import {
  computeNotificationExpiry,
  countUnreadNotifications,
  EPHEMERAL_CONTENT_TTL_MS,
  filterActiveNotifications,
  isNotificationForStudent,
  NOTIFICATION_MAX_TTL_MS,
  type AppNotification,
} from '@/domain/notification';

const baseNotif = (overrides: Partial<AppNotification>): AppNotification => ({
  id: 'n1',
  kind: 'announcement',
  actorId: 'other',
  actorName: 'Andrea',
  title: 'Aviso',
  body: 'Detalle',
  createdAt: 1000,
  ...overrides,
});

describe('Notifications domain & career matching', () => {
  it('filtra interacciones personales solo para el dueño y excluye acciones propias', () => {
    const storyReact = baseNotif({ kind: 'story_reaction', recipientId: 'me', actorId: 'peer' });
    const otherReact = baseNotif({ kind: 'moment_comment', recipientId: 'someone-else', actorId: 'peer' });
    const ownAction = baseNotif({ kind: 'story_comment', recipientId: 'me', actorId: 'me' });

    expect(isNotificationForStudent(storyReact, 'me', 'ti-software')).toBe(true);
    expect(isNotificationForStudent(otherReact, 'me', 'ti-software')).toBe(false);
    expect(isNotificationForStudent(ownAction, 'me', 'ti-software')).toBe(false);
  });

  it('filtra avisos de apoyo escolar por la carrera elegida por el estudiante', () => {
    const tiPost = baseNotif({ kind: 'academic_post', career: 'ti-software' });
    const gastroPost = baseNotif({ kind: 'academic_post', career: 'gastronomia' });
    const schoolAnnouncement = baseNotif({ kind: 'announcement' });

    expect(isNotificationForStudent(tiPost, 'me', 'ti-software')).toBe(true);
    expect(isNotificationForStudent(gastroPost, 'me', 'ti-software')).toBe(false);
    expect(isNotificationForStudent(gastroPost, 'me', undefined)).toBe(true);
    expect(isNotificationForStudent(schoolAnnouncement, 'me', 'ti-software')).toBe(true);
  });

  it('cuenta notificaciones sin leer desde la última visita', () => {
    const items = [
      baseNotif({ id: '1', createdAt: 500 }),
      baseNotif({ id: '2', createdAt: 1500 }),
      baseNotif({ id: '3', createdAt: 2500 }),
    ];
    expect(countUnreadNotifications(items, 1000)).toBe(2);
    expect(countUnreadNotifications(items, 3000)).toBe(0);
  });

  it('infiere la carrera UTSV a partir del texto del grupo', () => {
    expect(matchCareerFromGroup('10-A Software')).toBe('ti-software');
    expect(matchCareerFromGroup('5B Mecatrónica')).toBe('mecatronica');
    expect(matchCareerFromGroup('3-C Gastronomía')).toBe('gastronomia');
    expect(matchCareerFromGroup('Grupo general')).toBeUndefined();
  });

  it('expira notificaciones en 24h (momentos/historias) o máx 48h y oculta huérfanas borradas', () => {
    const t0 = 1_000_000;
    const momentNotif = baseNotif({ id: 'm1', kind: 'moment_reaction', recipientId: 'me', targetId: 'mom-1', createdAt: t0 });
    const storyNotif = baseNotif({ id: 's1', kind: 'story_comment', recipientId: 'me', targetId: 'st-1', createdAt: t0 });
    const noticeNotif = baseNotif({ id: 'a1', kind: 'announcement', createdAt: t0 });
    const acadNotif = baseNotif({ id: 'ap1', kind: 'academic_post', targetId: 'post-1', createdAt: t0 });

    expect(computeNotificationExpiry('moment_reaction', t0)).toBe(t0 + EPHEMERAL_CONTENT_TTL_MS);
    expect(computeNotificationExpiry('announcement', t0)).toBe(t0 + NOTIFICATION_MAX_TTL_MS);
    expect(computeNotificationExpiry('announcement', t0, t0 + 99 * 3600_000)).toBe(t0 + NOTIFICATION_MAX_TTL_MS);

    // Dentro de 1 hora y con contenido activo: todas vivas
    const aliveEarly = filterActiveNotifications([momentNotif, storyNotif, noticeNotif, acadNotif], {
      now: t0 + 3600_000,
      momentsLoaded: true,
      activeMomentIds: new Set(['mom-1']),
      storiesLoaded: true,
      activeStoryIds: new Set(['st-1']),
      academicLoaded: true,
      activeAcademicIds: new Set(['post-1']),
    });
    expect(aliveEarly).toHaveLength(4);

    // Si borran el momento, la historia o la duda académica: desaparecen de inmediato
    const afterDeletes = filterActiveNotifications([momentNotif, storyNotif, noticeNotif, acadNotif], {
      now: t0 + 3600_000,
      momentsLoaded: true,
      activeMomentIds: new Set(),
      storiesLoaded: true,
      activeStoryIds: new Set(),
      academicLoaded: true,
      activeAcademicIds: new Set(),
    });
    expect(afterDeletes.map((n) => n.id)).toEqual(['a1']);

    // Pasadas 25h: las de momento/historia ya expiraron, el anuncio sigue hasta antes de 48h
    const at25h = filterActiveNotifications([momentNotif, storyNotif, noticeNotif], {
      now: t0 + 25 * 3600_000,
    });
    expect(at25h.map((n) => n.id)).toEqual(['a1']);

    // Pasadas 48h exactas: ninguna notificación permanece
    expect(filterActiveNotifications([noticeNotif, acadNotif], { now: t0 + NOTIFICATION_MAX_TTL_MS })).toEqual([]);
  });

  it('solo cuenta mensajes activos (<24h) y no leídos en Chat Global', () => {
    const now = 100 * 3600_000;
    const msgs = [
      { id: 'old', authorId: 'peer', authorName: 'Ana', text: 'Ayer', createdAt: now - 25 * 3600_000 },
      { id: 'seen', authorId: 'peer', authorName: 'Ana', text: 'Visto', createdAt: now - 2 * 3600_000 },
      { id: 'new', authorId: 'peer', authorName: 'Ana', text: 'Hola', createdAt: now - 10_000 },
    ];
    expect(countUnread(msgs, 'me', now - 1 * 3600_000, now)).toBe(1);
    expect(countUnread(msgs, 'me', now, now)).toBe(0);
  });
});
