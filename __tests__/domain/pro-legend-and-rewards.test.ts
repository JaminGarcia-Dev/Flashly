import { ACADEMIC_REWARD_POINTS, summarizeMentorRewards } from '@/domain/academic-support';
import { dayId } from '@/domain/flash-window';
import { getEffectiveMaxUploadBytes, getEffectiveMembership, isProLegend, MEMBERSHIP_PLANS } from '@/domain/membership';
import { isNotificationForStudent, type AppNotification } from '@/domain/notification';
import { calculateStreak } from '@/domain/streak';
import { validateAttachmentUpload } from '@/domain/url-security';

const daysAgo = (base: Date, offset: number): string => {
  const d = new Date(base);
  d.setDate(d.getDate() - offset);
  return dayId(d);
};

describe('Flashly Pro Legend para admins y recompensas de Apoyo Escolar', () => {
  it('activa Flashly Pro Legend automáticamente para administradores', () => {
    expect(isProLegend({ isAdmin: true })).toBe(true);
    expect(isProLegend({ isAdmin: false })).toBe(false);
    expect(getEffectiveMembership({ isAdmin: true }).id).toBe('pro');
    expect(getEffectiveMembership({ isAdmin: true }).name).toBe(MEMBERSHIP_PLANS.pro.name);
    expect(getEffectiveMembership({ isAdmin: false }).id).toBe('free');
    expect(getEffectiveMaxUploadBytes('file', true)).toBe(150 * 1024 * 1024);
    expect(getEffectiveMaxUploadBytes('image', false)).toBe(10 * 1024 * 1024);
  });

  it('permite adjuntos pesados de hasta 150 MB cuando Pro Legend pasa maxBytesOverride', () => {
    const proLimit = getEffectiveMaxUploadBytes('file', true);
    expect(() =>
      validateAttachmentUpload({
        fileName: 'proyecto-final.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 80 * 1024 * 1024,
        kind: 'file',
        maxBytesOverride: proLimit,
      }),
    ).not.toThrow();

    expect(() =>
      validateAttachmentUpload({
        fileName: 'demasiado.zip',
        mimeType: 'application/zip',
        sizeBytes: proLimit + 1,
        kind: 'file',
        maxBytesOverride: proLimit,
      }),
    ).toThrow(/límite/i);
  });

  it('protege la racha semanal cuando weeklyFreeze (Pro Legend) está activo', () => {
    const ref = new Date(2026, 10, 14, 12, 0, 0);
    const daysWithOneGap = [daysAgo(ref, 0), daysAgo(ref, 2), daysAgo(ref, 3)];
    expect(calculateStreak(daysWithOneGap, ref).count).toBe(1);
    expect(calculateStreak(daysWithOneGap, ref, { weeklyFreeze: true }).count).toBe(3);

    const daysWithTwoConsecutiveGaps = [daysAgo(ref, 0), daysAgo(ref, 3)];
    expect(calculateStreak(daysWithTwoConsecutiveGaps, ref, { weeklyFreeze: true }).count).toBe(1);
  });

  it('calcula recompensas Mentor UTSV y entrega notificaciones directas aunque difiera la carrera', () => {
    const items: AppNotification[] = [
      {
        id: 'n1',
        kind: 'academic_post',
        recipientId: 'helper-1',
        career: 'gastronomia',
        actorId: 'author-1',
        actorName: 'Ana',
        title: '🏆 ¡Recompensa de Apoyo Escolar!',
        body: 'Gracias',
        reaction: '🏆',
        createdAt: 1000,
      },
      {
        id: 'n2',
        kind: 'academic_post',
        recipientId: 'other-user',
        career: 'ti-software',
        actorId: 'author-2',
        actorName: 'Luis',
        title: '🏆 ¡Recompensa de Apoyo Escolar!',
        body: 'Gracias',
        reaction: '🏆',
        createdAt: 2000,
      },
    ];

    expect(isNotificationForStudent(items[0], 'helper-1', 'ti-software')).toBe(true);
    expect(isNotificationForStudent(items[1], 'helper-1', 'ti-software')).toBe(false);
    expect(summarizeMentorRewards(items, 'helper-1')).toEqual({
      helps: 1,
      points: ACADEMIC_REWARD_POINTS,
    });

    // Conserva puntos de mentoría mediante academicPosts aunque las notificaciones ya hayan expirado (48 h)
    expect(
      summarizeMentorRewards([], 'helper-1', [{ id: 'post-1', solved: true, helperId: 'helper-1' }]),
    ).toEqual({
      helps: 1,
      points: ACADEMIC_REWARD_POINTS,
    });

    // No duplica puntos cuando la notificación aún está vigente y apunta al mismo post resuelto
    expect(
      summarizeMentorRewards(
        [{ kind: 'academic_post', recipientId: 'helper-1', reaction: '🏆', targetId: 'post-1' }],
        'helper-1',
        [{ id: 'post-1', solved: true, helperId: 'helper-1' }],
      ),
    ).toEqual({
      helps: 1,
      points: ACADEMIC_REWARD_POINTS,
    });
  });
});
