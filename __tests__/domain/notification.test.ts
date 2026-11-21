import { matchCareerFromGroup } from '@/domain/academic-support';
import {
  countUnreadNotifications,
  isNotificationForStudent,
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
});
