import { z } from 'zod';

import { UTSV_CAREER_IDS, type UtsvCareer } from './academic-support';
import {
  DEFAULT_INSTITUTION,
  getAllowedDomains,
  isTeacherDomainEmail,
  matchesInstitutionDomain,
} from './institution';
import type { AvatarFrameId, ProfileBannerId, ProfileCardStyleId, SocialLinks } from './personalization';

export { parseOrThrow } from './validation';

export const INSTITUTION_DOMAIN = DEFAULT_INSTITUTION.studentDomains[0] ?? 'alumnos.utsv.edu.mx';
export const TEACHER_DOMAIN = DEFAULT_INSTITUTION.teacherDomains[0] ?? 'utsv.edu.mx';
export const PROFILE_LIMITS = {
  name: 60,
  group: 40,
  bio: 120,
  moodStatus: 40,
  profileNote: 60,
  profileSong: 160,
  socialHandle: 80,
  maxInterests: 5,
  maxPinnedMoments: 3,
} as const;

export const SEMESTER_VALUES = ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°'] as const;

export const PRONOUN_OPTIONS = ['Ella', 'Él', 'Elle', 'Prefiero no decir'] as const;

/** Normaliza cuatrimestres heredados ('5', '5o', '5°') al formato estándar '1°'..'10°'. */
export const normalizeSemester = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const match = value.trim().match(/^(\d{1,2})/);
  if (!match) return undefined;
  const num = Number(match[1]);
  if (!Number.isInteger(num) || num < 1 || num > 10) return undefined;
  return `${num}°`;
};

/** Formatea un cuatrimestre evitando duplicar el símbolo '°' (p. ej. nunca '5°°'). */
export const formatSemesterLabel = (value?: string | null, full = false): string | undefined => {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  const normalized = normalizeSemester(trimmed) ?? (trimmed.endsWith('°') ? trimmed : `${trimmed}°`);
  return full ? `${normalized} Cuatrimestre` : normalized;
};

export type Student = {
  uid: string;
  email: string;
  name: string;
  group: string;
  bio?: string;
  photoUrl?: string;
  isAdmin?: boolean;
  verified: boolean;
  avatarFrame?: AvatarFrameId;
  bannerTheme?: ProfileBannerId;
  moodStatus?: string;
  career?: UtsvCareer;
  semester?: string;
  pronouns?: string;
  featuredBadge?: string;
  favoriteReaction?: string;
  profileNote?: string;
  profileNoteUpdatedAt?: number;
  profileSong?: string;
  socialLinks?: SocialLinks;
  pinnedMoments?: string[];
  interests?: string[];
  cardStyle?: ProfileCardStyleId;
  showStreakBuddy?: boolean;
  publishedDays?: string[];
  expoPushToken?: string;
};

/** Indica si una cuenta estudiantil existente requiere completar o actualizar carrera o cuatrimestre (1°–10°). */
export const needsAcademicProfileUpdate = (
  student: Pick<Student, 'email' | 'career' | 'semester'> | null | undefined,
): boolean => {
  if (!student || isTeacherDomainEmail(student.email, DEFAULT_INSTITUTION)) return false;
  return !student.career || !normalizeSemester(student.semester);
};

const institutionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email('Escribe un correo válido.')
  .refine(
    (email) => matchesInstitutionDomain(email, DEFAULT_INSTITUTION),
    `Usa tu correo institucional @${INSTITUTION_DOMAIN} o @${TEACHER_DOMAIN}.`,
  );

const password = z.string().min(8, 'La contraseña necesita al menos 8 caracteres.');

export const signInSchema = z.object({ email: institutionalEmail, password });

export const signUpSchema = signInSchema.extend({
  name: z.string().trim().min(3, 'Escribe tu nombre completo.').max(PROFILE_LIMITS.name, 'El nombre es demasiado largo.'),
  group: z.string().trim().max(PROFILE_LIMITS.group, 'El grupo es demasiado largo.'),
  career: z.enum(UTSV_CAREER_IDS).optional(),
  semester: z.string().trim().max(20).optional(),
});

export const emailSchema = z.object({ email: institutionalEmail });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

export const isInstitutionalEmail = (email: string): boolean => institutionalEmail.safeParse(email).success;

export const isTeacherEmail = (email: string): boolean => isTeacherDomainEmail(email, DEFAULT_INSTITUTION);

/**
 * Autocompleta el dominio institucional activo: con escribir la matrícula basta.
 * "dsm123" → ["dsm123@alumnos.utsv.edu.mx", "dsm123@utsv.edu.mx"].
 */
export const completeEmail = (input: string): string[] => {
  const value = input.trim().toLowerCase();
  if (!value || /\s/.test(value)) return [];
  const [user, typedDomain = ''] = value.split('@');
  if (!user) return [];
  return getAllowedDomains(DEFAULT_INSTITUTION)
    .filter((domain) => domain.startsWith(typedDomain) && domain !== typedDomain)
    .map((domain) => `${user}@${domain}`);
};

export const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? '';
