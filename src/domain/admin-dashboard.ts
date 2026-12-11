import { matchCareerFromGroup, UTSV_CAREERS, type AcademicPost, type UtsvCareer } from './academic-support';
import type { ChatMessage } from './chat-message';
import type { Classmate } from './classmate';
import type { CampusEvent } from './event';
import type { Moment } from './moment';
import type { ContentReport } from './ports';
import type { Promotion } from './promotion';
import type { Story } from './story';

export type AdminMetrics = {
  totalUsers: number;
  adminUsers: number;
  teachersCount: number;
  publishedTodayUsers: number;
  momentsCount: number;
  storiesCount: number;
  upcomingEventsCount: number;
  activeNoticesCount: number;
  promotionsCount: number;
  academicOpenCount: number;
  academicSolvedCount: number;
  chatMessagesCount: number;
  pendingReportsCount: number;
  totalReportsCount: number;
};

export type CareerStat = {
  career: UtsvCareer | 'unassigned';
  label: string;
  count: number;
};

/** Calcula los indicadores en vivo del centro administrativo sin mutar los arreglos fuente. */
export const computeAdminMetrics = (input: {
  people: Classmate[];
  moments: Moment[];
  stories: Story[];
  events: CampusEvent[];
  promotions: Promotion[];
  academicPosts: AcademicPost[];
  chatMessages: ChatMessage[];
  reports: ContentReport[];
  todayDayId: string;
}): AdminMetrics => {
  const adminUsers = input.people.filter((p) => p.isAdmin === true).length;
  const teachersCount = input.people.filter((p) => !p.career && /maestro|docente|prof/i.test(p.group || '')).length;
  const publishedTodayUsers = input.people.filter((p) => p.publishedDays?.includes(input.todayDayId)).length;
  const activeNoticesCount = input.events.filter((e) => e.kind === 'aviso').length;
  const academicSolvedCount = input.academicPosts.filter((p) => p.solved).length;
  const pendingReportsCount = input.reports.filter((r) => r.status === 'pending').length;

  return {
    totalUsers: input.people.length,
    adminUsers,
    teachersCount,
    publishedTodayUsers: Math.max(publishedTodayUsers, input.moments.length),
    momentsCount: input.moments.length,
    storiesCount: input.stories.length,
    upcomingEventsCount: input.events.length,
    activeNoticesCount,
    promotionsCount: input.promotions.length,
    academicOpenCount: input.academicPosts.length - academicSolvedCount,
    academicSolvedCount,
    chatMessagesCount: input.chatMessages.length,
    pendingReportsCount,
    totalReportsCount: input.reports.length,
  };
};

const isTeacherGroup = (group?: string): boolean => /maestro|docente|prof/i.test(group || '');

/** Resuelve la carrera efectiva de un perfil (carrera guardada o inferida desde grupo en alumnos). */
export const resolvePersonCareer = (person: Pick<Classmate, 'career' | 'group'>): UtsvCareer | undefined => {
  if (person.career && person.career in UTSV_CAREERS) return person.career;
  if (isTeacherGroup(person.group)) return undefined;
  return matchCareerFromGroup(person.group);
};

/** Agrupa la matrícula visible del campus por carrera UTSV ordenada de mayor a menor. */
export const computeCareerBreakdown = (people: Classmate[]): CareerStat[] => {
  const counts = new Map<UtsvCareer | 'unassigned', number>();
  for (const person of people) {
    const resolved = resolvePersonCareer(person);
    const key: UtsvCareer | 'unassigned' = resolved ?? 'unassigned';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([career, count]) => ({
      career,
      label: career === 'unassigned' ? 'Docentes / Sin carrera asignada' : UTSV_CAREERS[career].shortName,
      count,
    }))
    .sort((a, b) => b.count - a.count);
};

export type UserAdminFilter = 'all' | 'admins' | 'published_today' | 'no_career';

export const filterAdminDirectory = (
  people: Classmate[],
  query: string,
  filter: UserAdminFilter,
  todayDayId: string,
): Classmate[] => {
  const q = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  return people
    .filter((person) => {
      if (filter === 'admins' && !person.isAdmin) return false;
      if (filter === 'published_today' && !person.publishedDays?.includes(todayDayId)) return false;
      if (filter === 'no_career' && resolvePersonCareer(person)) return false;
      if (!q) return true;
      const hay = `${person.name} ${person.group} ${person.career ?? ''} ${person.semester ?? ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => Number(b.isAdmin === true) - Number(a.isAdmin === true) || a.name.localeCompare(b.name));
};

/** Construye un reporte JSON estructurado y seguro (sin correos) para exportar desde PC. */
export const buildAdminAuditExport = (input: {
  mode: 'cloud' | 'demo';
  generatedAt: number;
  metrics: AdminMetrics;
  careers: CareerStat[];
  reports: ContentReport[];
}) => ({
  app: 'Flashly UTSV',
  exportedAtIso: new Date(input.generatedAt).toISOString(),
  mode: input.mode,
  metrics: input.metrics,
  careers: input.careers,
  pendingReports: input.reports.filter((r) => r.status === 'pending').map((r) => ({
    id: r.id,
    kind: r.kind,
    targetId: r.targetId,
    createdAt: r.createdAt,
  })),
});
