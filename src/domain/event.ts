import { z } from 'zod';

import { UTSV_CAREERS, UTSV_CAREER_IDS, type UtsvCareer } from './academic-support';
import { DomainError } from './domain-error';
import type { CoverFitMode } from './media-aspect';
import { normalizeSemester } from './student';
import { parseOrThrow } from './validation';

export type EventKind = 'evento' | 'aviso';

/** Evento o anuncio escolar del campus publicado por un administrador. Las fechas son milisundos. */
export type CampusEvent = {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  imageAspect?: number;
  imageFit?: CoverFitMode;
  location?: string;
  kind?: EventKind;
  isPermanent?: boolean;
  /** Segmentación opcional por carrera UTSV (omitido = toda la universidad). */
  targetCareer?: UtsvCareer;
  /** Segmentación opcional por cuatrimestre ('1°'..'10°'; omitido = todos). */
  targetSemester?: string;
  startsAt: number;
  endsAt: number;
  createdBy: string;
};

export type NewCampusEvent = Omit<CampusEvent, 'id'>;

export const EVENT_LIMITS = { title: 80, description: 280, location: 40 } as const;
/** Duraciones variables que el administrador puede elegir, en minutos (desde 30 min hasta 60 días). */
export const EVENT_DURATIONS = [30, 60, 120, 180, 240, 720, 1440, 4320, 10080, 21600, 43200, 86400] as const;
export const EVENT_MAX_DAYS_AHEAD = 60;
/** Margen para no rechazar un evento que empieza "justo ahora". */
const PAST_TOLERANCE_MS = 15 * 60_000;
const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;
const PERMANENT_SPAN_DAYS = 3650;

export type EventStatus = 'live' | 'soon' | 'upcoming' | 'ended';

export const eventStatus = (event: Pick<CampusEvent, 'startsAt' | 'endsAt' | 'isPermanent'>, now: number): EventStatus => {
  if (event.isPermanent) return 'live';
  if (now >= event.endsAt) return 'ended';
  if (now >= event.startsAt) return 'live';
  return event.startsAt - now <= HOUR_MS ? 'soon' : 'upcoming';
};

/** Eventos y anuncios vigentes (o permanentes), del más próximo al más lejano. */
export const upcomingEvents = <T extends Pick<CampusEvent, 'startsAt' | 'endsAt' | 'isPermanent'>>(
  events: T[],
  now: number,
): T[] =>
  events
    .filter((event) => Boolean(event.isPermanent) || event.endsAt > now)
    .sort((a, b) => a.startsAt - b.startsAt);

/** Filtra avisos/eventos por carrera y cuatrimestre de forma opcional. */
export const filterEventsByAudience = <T extends Pick<CampusEvent, 'targetCareer' | 'targetSemester'>>(
  events: T[],
  options: {
    career?: UtsvCareer | 'all';
    semester?: string | 'all';
    /** Si es true (vista alumno), también incluye avisos generales sin restricción; si es false, coincidencia exacta. */
    includeGeneral?: boolean;
  },
): T[] => {
  const careerFilter = options.career && options.career !== 'all' ? options.career : undefined;
  const semesterFilter = options.semester && options.semester !== 'all' ? normalizeSemester(options.semester) : undefined;
  const includeGeneral = options.includeGeneral ?? true;

  return events.filter((event) => {
    if (careerFilter) {
      if (event.targetCareer && event.targetCareer !== careerFilter) return false;
      if (!includeGeneral && !event.targetCareer) return false;
    }
    if (semesterFilter) {
      const evSem = normalizeSemester(event.targetSemester);
      if (evSem && evSem !== semesterFilter) return false;
      if (!includeGeneral && !evSem) return false;
    }
    return true;
  });
};

/** Etiqueta resumida para tarjetas de evento/aviso cuando tienen carrera o cuatrimestre específico. */
export const formatEventAudienceLabel = (
  event: Pick<CampusEvent, 'targetCareer' | 'targetSemester'>,
): string | null => {
  const parts: string[] = [];
  if (event.targetCareer && UTSV_CAREERS[event.targetCareer]) {
    const meta = UTSV_CAREERS[event.targetCareer];
    parts.push(`${meta.badge} ${meta.shortName}`);
  }
  const sem = normalizeSemester(event.targetSemester);
  if (sem) parts.push(`${sem} Cuatri`);
  return parts.length > 0 ? parts.join(' · ') : null;
};

const draftSchema = z.object({
  title: z.string().trim().min(3, 'El título debe tener al menos 3 letras.').max(EVENT_LIMITS.title, 'El título es demasiado largo.'),
  description: z.string().trim().max(EVENT_LIMITS.description, 'La descripción es demasiado larga.'),
  location: z.string().trim().max(EVENT_LIMITS.location, 'El nombre del lugar es demasiado largo.'),
  startsAt: z.number().int(),
  durationMinutes: z.number().int().min(15, 'Elige una duración válida.').max(90 * 24 * 60, 'Elige una duración válida.'),
  kind: z.enum(['evento', 'aviso']).optional(),
  isPermanent: z.boolean().optional(),
  targetCareer: z.enum(UTSV_CAREER_IDS).optional(),
  targetSemester: z.string().trim().max(20).optional(),
  imageAspect: z.number().min(0.3).max(3).optional(),
  imageFit: z.enum(['contain', 'cover']).optional(),
});

export type EventDraft = z.input<typeof draftSchema>;

/**
 * Valida el borrador del administrador y lo convierte en un evento o aviso listo para guardar.
 * Se llama antes de subir la portada, así un error no desperdicia la subida.
 */
export const buildEvent = (draft: EventDraft, createdBy: string, now: number): NewCampusEvent => {
  const valid = parseOrThrow(draftSchema, draft);
  if (valid.startsAt < now - PAST_TOLERANCE_MS) throw new DomainError('Elige una fecha y hora que no hayan pasado.', 'event/past');
  if (valid.startsAt > now + EVENT_MAX_DAYS_AHEAD * DAY_MS) {
    throw new DomainError(`Solo puedes programar eventos hasta ${EVENT_MAX_DAYS_AHEAD} días antes.`, 'event/too-far');
  }
  const endsAt = valid.isPermanent
    ? valid.startsAt + PERMANENT_SPAN_DAYS * DAY_MS
    : valid.startsAt + valid.durationMinutes * 60_000;
  const targetSemester = normalizeSemester(valid.targetSemester);

  return {
    title: valid.title,
    description: valid.description || undefined,
    location: valid.location || undefined,
    ...(valid.kind ? { kind: valid.kind } : {}),
    ...(valid.isPermanent ? { isPermanent: true } : {}),
    ...(valid.targetCareer ? { targetCareer: valid.targetCareer } : {}),
    ...(targetSemester ? { targetSemester } : {}),
    ...(valid.imageAspect ? { imageAspect: valid.imageAspect } : {}),
    ...(valid.imageFit ? { imageFit: valid.imageFit } : {}),
    startsAt: valid.startsAt,
    endsAt,
    createdBy,
  };
};
