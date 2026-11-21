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
