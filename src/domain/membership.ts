import type { MediaKind } from './ports';
import type { Student } from './student';

/**
 * Modelo de Dominio: Membresías Flashly (Free / Plus / Pro)
 * Niveles de suscripción diseñados para estudiantes universitarios con precios accesibles en MXN.
 */

export type MembershipTier = 'free' | 'plus' | 'pro';

export type MembershipPlan = {
  id: MembershipTier;
  name: string;
  priceMxn: number;
  period: 'mes' | 'gratis';
  tagline: string;
  badge: string;
  accentColor: string;
  perks: string[];
  maxAttachmentMb: number;
  streakFreezesPerMonth: number;
  animatedAvatar: boolean;
  stealthStoryMode: boolean;
  exclusiveThemes: boolean;
};

export const MEMBERSHIP_PLANS: Record<MembershipTier, MembershipPlan> = {
  free: {
    id: 'free',
    name: 'Flashly Free',
    priceMxn: 0,
    period: 'gratis',
    tagline: 'Lo esencial para tu día a día en el campus',
    badge: 'Estudiante',
    accentColor: '#A1A1AA',
    perks: [
      '1 Flash dual al día',
      'Historias efímeras al publicar',
      'Chat de campus y DMs estándar (15MB)',
      '1 congelador de racha de emergencia al mes',
    ],
    maxAttachmentMb: 15,
    streakFreezesPerMonth: 1,
    animatedAvatar: false,
    stealthStoryMode: false,
    exclusiveThemes: false,
  },
  plus: {
    id: 'plus',
    name: 'Flashly Plus',
    priceMxn: 29,
    period: 'mes',
    tagline: 'Para estudiantes activos que quieren destacar',
    badge: 'Plus UTSV',
    accentColor: '#00E599',
    perks: [
      'Insignia de verificación turquesa neón',
      'Envío de archivos de hasta 50MB en DMs',
      '2 congeladores de racha mensuales',
      'Personalización avanzada de tarjeta y notas',
      '3 paletas de colores exclusivas para la app',
    ],
    maxAttachmentMb: 50,
    streakFreezesPerMonth: 2,
    animatedAvatar: false,
    stealthStoryMode: false,
    exclusiveThemes: true,
  },
  pro: {
    id: 'pro',
    name: 'Flashly Pro Legend',
    priceMxn: 59,
    period: 'mes',
    tagline: 'La experiencia definitiva sin límites en Flashly',
    badge: 'Leyenda Pro',
    accentColor: '#D4FF00',
    perks: [
      'Todo lo incluido en Flashly Plus',
      'Avatar animado con GIF en perfil',
      'Modo incógnito: ve historias sin marcar visto',
      'Congeladores de racha ilimitados (1/semana)',
      'Adjuntos pesados de hasta 150MB en DMs',
      'Soporte y dudas escolares prioritarias',
      'Acceso anticipado a nuevas funciones de campus',
    ],
    maxAttachmentMb: 150,
    streakFreezesPerMonth: 4,
    animatedAvatar: true,
    stealthStoryMode: true,
    exclusiveThemes: true,
  },
};

const STANDARD_MAX_UPLOAD_BYTES: Record<MediaKind, number> = {
  image: 10 * 1024 * 1024,
  audio: 25 * 1024 * 1024,
  video: 25 * 1024 * 1024,
  file: 25 * 1024 * 1024,
};

/** Los administradores reciben automáticamente todos los beneficios de Flashly Pro Legend. */
export const isProLegend = (student?: Pick<Student, 'isAdmin'> | null): boolean => student?.isAdmin === true;

/** Plan efectivo activo para el usuario según su rol o membresía. */
export const getEffectiveMembership = (student?: Pick<Student, 'isAdmin'> | null): MembershipPlan =>
  isProLegend(student) ? MEMBERSHIP_PLANS.pro : MEMBERSHIP_PLANS.free;

/** Límite máximo de subida por tipo de archivo según membresía activa. */
export const getEffectiveMaxUploadBytes = (kind: MediaKind, isPro = false): number =>
  isPro ? MEMBERSHIP_PLANS.pro.maxAttachmentMb * 1024 * 1024 : STANDARD_MAX_UPLOAD_BYTES[kind];
