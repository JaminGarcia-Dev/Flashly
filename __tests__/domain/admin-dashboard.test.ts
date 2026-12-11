import {
  buildAdminAuditExport,
  computeAdminMetrics,
  computeCareerBreakdown,
  filterAdminDirectory,
} from '@/domain/admin-dashboard';
import type { AcademicPost } from '@/domain/academic-support';
import type { ChatMessage } from '@/domain/chat-message';
import type { Classmate } from '@/domain/classmate';
import type { CampusEvent } from '@/domain/event';
import type { Moment } from '@/domain/moment';
import type { ContentReport } from '@/domain/ports';
import type { Promotion } from '@/domain/promotion';
import type { Story } from '@/domain/story';

const people: Classmate[] = [
  { id: 'u1', name: 'José Jamín', group: '10-A', career: 'ti-software', isAdmin: true, publishedDays: ['2026-12-09'] },
  { id: 'u2', name: 'Bárbara Díaz', group: '10-A', career: 'ti-software', isAdmin: false, publishedDays: ['2026-12-09'] },
  { id: 'u3', name: 'Mtra. Esbeidy', group: 'Docente', isAdmin: false },
];

const moments: Moment[] = [
  { id: '2026-12-09_u1', authorId: 'u1', authorName: 'José', back: 0, front: 0, caption: 'En demo', createdAt: 1, late: false, likes: [] },
];

const stories: Story[] = [
  { id: 's1', authorId: 'u2', authorName: 'Bárbara', mediaUri: 'https://x.test/s.jpg', createdAt: 1, views: [] },
];

const events: CampusEvent[] = [
  { id: 'e1', title: 'Aviso becas', kind: 'aviso', startsAt: 1, endsAt: 9999999999999, createdBy: 'u1' },
  { id: 'e2', title: 'Feria UTSV', kind: 'evento', startsAt: 1, endsAt: 9999999999999, createdBy: 'u1' },
];

const promotions: Promotion[] = [
  {
    id: 'p1',
    businessName: 'Café UTSV',
    title: '2x1',
    description: 'Café',
    discountBadge: '2x1',
    category: 'comida',
    location: 'Entrada',
    couponCode: 'CAFE2X1',
    isPlusExclusive: false,
    isPermanent: true,
    validUntil: 'Permanente',
  },
];

const academicPosts: AcademicPost[] = [
  { id: 'a1', career: 'ti-software', type: 'duda', title: 'React hooks', description: 'Ayuda', authorId: 'u2', authorName: 'Bárbara', createdAt: 1, solved: false, likes: [], commentsCount: 0 },
  { id: 'a2', career: 'ti-software', type: 'proyecto', title: 'Integradora', description: 'Listo', authorId: 'u1', authorName: 'José', createdAt: 2, solved: true, likes: [], commentsCount: 1 },
];

const chatMessages: ChatMessage[] = [
  { id: 'c1', authorId: 'u2', authorName: 'Bárbara', text: 'Hola', createdAt: 1 },
];

const reports: ContentReport[] = [
  { id: 'r1', kind: 'moment', targetId: '2026-12-09_u1', authorId: 'u1', reportedBy: 'u2', createdAt: 10, status: 'pending' },
  { id: 'r2', kind: 'message', targetId: 'c1', authorId: 'u2', reportedBy: 'u1', createdAt: 20, status: 'dismissed', resolvedBy: 'u1' },
];

describe('admin dashboard analytics y directorio', () => {
  it('calcula métricas globales correctas del campus', () => {
    const metrics = computeAdminMetrics({
      people,
      moments,
      stories,
      events,
      promotions,
      academicPosts,
      chatMessages,
      reports,
      todayDayId: '2026-12-09',
    });

    expect(metrics.totalUsers).toBe(3);
    expect(metrics.adminUsers).toBe(1);
    expect(metrics.teachersCount).toBe(1);
    expect(metrics.publishedTodayUsers).toBe(2);
    expect(metrics.upcomingEventsCount).toBe(2);
    expect(metrics.activeNoticesCount).toBe(1);
    expect(metrics.academicOpenCount).toBe(1);
    expect(metrics.academicSolvedCount).toBe(1);
    expect(metrics.pendingReportsCount).toBe(1);
    expect(metrics.totalReportsCount).toBe(2);
  });

  it('ordena carreras de mayor a menor e incluye docentes/sin carrera', () => {
    const breakdown = computeCareerBreakdown(people);
    expect(breakdown[0].career).toBe('ti-software');
    expect(breakdown[0].count).toBe(2);
    expect(breakdown[1].career).toBe('unassigned');
    expect(breakdown[1].count).toBe(1);
  });

  it('filtra usuarios por búsqueda sin acentos y filtros de rol', () => {
    expect(filterAdminDirectory(people, 'jose', 'all', '2026-12-09').map((u) => u.id)).toEqual(['u1']);
    expect(filterAdminDirectory(people, '', 'admins', '2026-12-09').map((u) => u.id)).toEqual(['u1']);
    expect(filterAdminDirectory(people, '', 'published_today', '2026-12-09').map((u) => u.id)).toEqual(['u1', 'u2']);
    expect(filterAdminDirectory(people, '', 'no_career', '2026-12-09').map((u) => u.id)).toEqual(['u3']);
  });

  it('exporta resumen JSON seguro solo con reportes pendientes y métricas', () => {
    const metrics = computeAdminMetrics({
      people, moments, stories, events, promotions, academicPosts, chatMessages, reports, todayDayId: '2026-12-09',
    });
    const careers = computeCareerBreakdown(people);
    const exported = buildAdminAuditExport({
      mode: 'cloud',
      generatedAt: 1700000000000,
      metrics,
      careers,
      reports,
    });

    expect(exported.app).toBe('Flashly UTSV');
    expect(exported.pendingReports).toHaveLength(1);
    expect(exported.pendingReports[0].id).toBe('r1');
  });
});
