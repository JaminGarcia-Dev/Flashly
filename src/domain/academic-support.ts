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
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorGroup?: string;
  createdAt: number;
  solved: boolean;
  likes: string[];
  commentsCount: number;
  attachments?: AcademicAttachment[];
  comments?: AcademicComment[];
};

export type NewAcademicPost = Pick<
  AcademicPost,
  'career' | 'type' | 'title' | 'description' | 'authorId' | 'authorName' | 'authorAvatar' | 'authorGroup'
>;

export const ACADEMIC_REWARD_POINTS = 50;

/** Resume las recompensas de mentoría recibidas al ayudar a otros compañeros a resolver sus dudas. */
export const summarizeMentorRewards = (
  notifications: readonly { kind?: string; recipientId?: string; reaction?: string }[],
  uid: string,
): { helps: number; points: number } => {
  if (!uid) return { helps: 0, points: 0 };
  const helps = notifications.filter(
    (item) => item.kind === 'academic_post' && item.recipientId === uid && item.reaction === '🏆',
  ).length;
  return { helps, points: helps * ACADEMIC_REWARD_POINTS };
};

export const filterPostsByCareer = (posts: AcademicPost[], career?: UtsvCareer | 'all'): AcademicPost[] => {
  if (!career || career === 'all') return posts;
  return posts.filter((p) => p.career === career);
};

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
