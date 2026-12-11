/**
 * Modelo de Dominio: Apoyo Escolar UTSV (Academic Hub)
 * Permite a los estudiantes solicitar u ofrecer ayuda por carreras, materias o proyectos.
 */

export type UtsvCareer =
  | 'gastronomia'
  | 'civil'
  | 'educacion'
  | 'turismo'
  | 'contaduria'
  | 'administracion'
  | 'logistica'
  | 'quimica'
  | 'mecanica'
  | 'mecatronica'
  | 'energias'
  | 'mantenimiento'
  | 'ti-software';

export type CareerMeta = {
  id: UtsvCareer;
  name: string;
  shortName: string;
  badge: string;
  color: string;
};

export const UTSV_CAREERS: Record<UtsvCareer, CareerMeta> = {
  gastronomia: { id: 'gastronomia', name: 'Gastronomía', shortName: 'Gastronomía', badge: '🍳', color: '#F97316' },
  civil: { id: 'civil', name: 'Ingeniería Civil', shortName: 'Ing. Civil', badge: '🏗️', color: '#64748B' },
  educacion: { id: 'educacion', name: 'Educación', shortName: 'Educación', badge: '📚', color: '#3B82F6' },
  turismo: { id: 'turismo', name: 'Gestión y Desarrollo Turístico', shortName: 'Turismo', badge: '✈️', color: '#06B6D4' },
  contaduria: { id: 'contaduria', name: 'Contaduría', shortName: 'Contaduría', badge: '🧾', color: '#14B8A6' },
  administracion: { id: 'administracion', name: 'Administración', shortName: 'Administración', badge: '📈', color: '#EC4899' },
  logistica: { id: 'logistica', name: 'Ingeniería Logística', shortName: 'Ing. Logística', badge: '🚚', color: '#EAB308' },
  quimica: { id: 'quimica', name: 'Ingeniería Química', shortName: 'Ing. Química', badge: '🧪', color: '#10B981' },
  mecanica: { id: 'mecanica', name: 'Ingeniería Mecánica', shortName: 'Ing. Mecánica', badge: '🔧', color: '#EF4444' },
  mecatronica: { id: 'mecatronica', name: 'Ingeniería Mecatrónica', shortName: 'Mecatrónica', badge: '🤖', color: '#8B5CF6' },
  energias: {
    id: 'energias',
    name: 'Ingeniería en Energía y Desarrollo Sostenible',
    shortName: 'Energía Sostenible',
    badge: '⚡',
    color: '#D4FF00',
  },
  mantenimiento: {
    id: 'mantenimiento',
    name: 'Ingeniería en Mantenimiento Industrial',
    shortName: 'Mantenimiento Ind.',
    badge: '⚙️',
    color: '#F59E0B',
  },
  'ti-software': {
    id: 'ti-software',
    name: 'Ingeniería en Tecnologías de la Información e Innovación Digital',
    shortName: 'TI e Innovación',
    badge: '💻',
    color: '#0066FF',
  },
};

export const UTSV_CAREER_IDS = Object.keys(UTSV_CAREERS) as [UtsvCareer, ...UtsvCareer[]];

export type AcademicPostType = 'duda' | 'proyecto' | 'apuntes' | 'asesoria';

/** Espacio inclusivo de acompañamiento elegido voluntariamente (nunca recolecta sexo biológico). */
export type AcademicAudience = 'general' | 'mujeres' | 'hombres' | 'lgbtq';

export type AcademicAudienceMeta = {
  id: AcademicAudience;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  color: string;
};

export const ACADEMIC_AUDIENCES: Record<AcademicAudience, AcademicAudienceMeta> = {
  general: {
    id: 'general',
    label: 'Comunidad General',
    shortLabel: 'General',
    badge: '🎓',
    description: 'Abierto a toda la comunidad estudiantil UTSV.',
    color: '#0066FF',
  },
  mujeres: {
    id: 'mujeres',
    label: 'Espacio Mujeres',
    shortLabel: 'Mujeres',
    badge: '🤝',
    description: 'Círculo de mentoría y apoyo seguro entre compañeras y mentoras.',
    color: '#EC4899',
  },
  hombres: {
    id: 'hombres',
    label: 'Espacio Hombres',
    shortLabel: 'Hombres',
    badge: '🧭',
    description: 'Círculo de acompañamiento entre compañeros y mentores.',
    color: '#06B6D4',
  },
  lgbtq: {
    id: 'lgbtq',
    label: 'Comunidad LGBTQ+',
    shortLabel: 'LGBTQ+',
    badge: '🏳️‍🌈',
    description: 'Espacio respetuoso y seguro para diversidad e inclusión universitaria.',
    color: '#8B5CF6',
  },
};

export const ACADEMIC_AUDIENCE_IDS = Object.keys(ACADEMIC_AUDIENCES) as [AcademicAudience, ...AcademicAudience[]];

export type AcademicAttachment = {
  type: 'pdf' | 'link' | 'image';
  title: string;
  url: string;
};

export type AcademicComment = {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  createdAt: number;
  isSolution?: boolean;
};

export type NewAcademicComment = Pick<AcademicComment, 'authorId' | 'authorName' | 'authorAvatar' | 'text'>;

export type AcademicPost = {
  id: string;
  career: UtsvCareer;
  type: AcademicPostType;
  audience?: AcademicAudience;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorGroup?: string;
  authorPronouns?: string;
  createdAt: number;
  solved: boolean;
  helperId?: string;
  likes: string[];
  commentsCount: number;
  attachments?: AcademicAttachment[];
  comments?: AcademicComment[];
};

export type NewAcademicPost = Pick<
  AcademicPost,
  'career' | 'type' | 'title' | 'description' | 'authorId' | 'authorName' | 'authorAvatar' | 'authorGroup' | 'audience' | 'authorPronouns'
>;

export const ACADEMIC_REWARD_POINTS = 50;

/** Resume las recompensas de mentoría recibidas al ayudar a compañeros, conservando historial tras expirar avisos. */
export const summarizeMentorRewards = (
  notifications: readonly { kind?: string; recipientId?: string; reaction?: string; targetId?: string }[],
  uid: string,
  academicPosts: readonly Pick<AcademicPost, 'id' | 'solved' | 'helperId'>[] = [],
): { helps: number; points: number } => {
  if (!uid) return { helps: 0, points: 0 };
  const solvedPostIds = new Set(
    academicPosts.filter((p) => p.solved && p.helperId === uid).map((p) => p.id),
  );
  const rewardNotifs = notifications.filter(
    (item) =>
      item.kind === 'academic_post' &&
      item.recipientId === uid &&
      item.reaction === '🏆' &&
      (!item.targetId || !solvedPostIds.has(item.targetId)),
  ).length;
  const helps = solvedPostIds.size + rewardNotifs;
  return { helps, points: helps * ACADEMIC_REWARD_POINTS };
};

export const filterPostsByCareer = (posts: AcademicPost[], career?: UtsvCareer | 'all'): AcademicPost[] => {
  if (!career || career === 'all') return posts;
  return posts.filter((p) => p.career === career);
};

export const filterAcademicPosts = (
  posts: AcademicPost[],
  filters: { career?: UtsvCareer | 'all'; audience?: AcademicAudience | 'all' },
): AcademicPost[] =>
  posts.filter((p) => {
    if (filters.career && filters.career !== 'all' && p.career !== filters.career) return false;
    if (filters.audience && filters.audience !== 'all') {
      return (p.audience ?? 'general') === filters.audience;
    }
    return true;
  });

const CAREER_KEYWORDS: [UtsvCareer, string[]][] = [
  ['gastronomia', ['gastro', 'cocina', 'culinar']],
  ['civil', ['civil', 'construc', 'topograf', 'obra']],
  ['educacion', ['educac', 'docen', 'pedagog']],
  ['turismo', ['turism', 'hotel', 'viaje']],
  ['contaduria', ['conta', 'finanz', 'fiscal']],
  ['administracion', ['admin', 'capital humano', 'gestion', 'gestión']],
  ['logistica', ['logist', 'logíst', 'transp', 'aduan']],
  ['quimica', ['quim', 'quím', 'farm']],
  ['mecanica', ['mecan', 'mecán', 'automot', 'maquin']],
  ['mecatronica', ['mecatr', 'robot', 'automat']],
  ['energias', ['energ', 'renov', 'solar']],
  ['mantenimiento', ['manten', 'mi ', 'industrial']],
  ['ti-software', ['ti', 'software', 'dsm', 'evnd', 'multiplataforma', 'redes', 'sistema', 'compu', 'inform']],
];

/** Infere la carrera UTSV a partir del texto del grupo cuando el alumno aún no la selecciona manualmente. */
export const matchCareerFromGroup = (group?: string): UtsvCareer | undefined => {
  if (!group?.trim()) return undefined;
  const normalized = group.trim().toLowerCase();
  for (const [career, keywords] of CAREER_KEYWORDS) {
    if (keywords.some((kw) => normalized.includes(kw))) return career;
  }
  return undefined;
};
