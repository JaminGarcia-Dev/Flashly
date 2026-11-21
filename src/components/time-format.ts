import { isSameDay } from '@/domain/event-schedule';
import type { Strings } from '@/constants/strings';

type TimeStrings = Strings['time'];

const DAY_MS = 24 * 60 * 60_000;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Miércoles 15 de octubre" / "Wednesday, October 15". */
export const longDate = (t: TimeStrings, ms = Date.now()): string => {
  const date = new Date(ms);
  return capitalize(t.longDate(t.days[date.getDay()], date.getDate(), t.months[date.getMonth()]));
};

/** "jue 16" / "Thu 16". */
export const shortDay = (t: TimeStrings, ms: number): string => {
  const date = new Date(ms);
  return `${t.daysShort[date.getDay()]} ${date.getDate()}`;
};

/** Hoy, Mañana o "jue 16" (para eventos y selectores de día). */
export const relativeDay = (t: TimeStrings, ms: number, now = Date.now()): string => {
  if (isSameDay(ms, now)) return t.today;
  if (isSameDay(ms, now + DAY_MS)) return t.tomorrow;
  return capitalize(shortDay(t, ms));
};

/** Hoy, Ayer o la fecha larga (separadores del chat). */
export const chatDay = (t: TimeStrings, ms: number, now = Date.now()): string => {
  if (isSameDay(ms, now)) return t.today;
  if (isSameDay(ms, now - DAY_MS)) return t.yesterday;
  return longDate(t, ms);
};

/** Mes abreviado y día para la insignia de calendario de un evento. */
export const calendarBadge = (t: TimeStrings, ms: number) => {
  const date = new Date(ms);
  return { month: t.monthsShort[date.getMonth()].toUpperCase(), day: String(date.getDate()) };
};

export const clock = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const timeRange = (start: number, end: number): string => `${clock(start)} – ${clock(end)}`;

export const timeAgo = (t: TimeStrings, ms: number, now = Date.now()): string => {
  const minutes = Math.max(0, Math.round((now - ms) / 60_000));
  if (minutes < 1) return t.now;
  if (minutes < 60) return t.minutesAgo(minutes);
  return t.hoursAgo(Math.round(minutes / 60));
};

/** Tiempo restante corto: "23 h" o "45 min". */
export const durationLeft = (t: TimeStrings, ms: number): string => {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  return minutes < 60 ? t.minutes(minutes) : t.hours(Math.round(minutes / 60));
};

/** Cuenta regresiva precisa de 24 h para historias y notas efímeras ("23h 59m", "45m", "30s"). */
export const countdown24h = (msRemaining: number): string => {
  if (msRemaining <= 0) return 'Expirada';
  if (msRemaining < 60_000) return `${Math.max(1, Math.ceil(msRemaining / 1000))}s`;
  const totalMinutes = Math.floor(msRemaining / 60_000);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
};

/** Duración elegible de un evento o aviso: "30 min", "2 h", "3 días". */
export const durationLabel = (t: TimeStrings, minutes: number): string => {
  if (minutes >= 1440) {
    const days = Math.round(minutes / 1440);
    return days === 1 ? '1 día' : `${days} días`;
  }
  return minutes < 60 ? t.minutes(minutes) : t.hours(minutes / 60);
};

/** Vigencia legible para tarjetas de evento o aviso (maneja permanentes y multi-día). */
export const formatEventSpan = (
  t: TimeStrings,
  event: { startsAt: number; endsAt: number; isPermanent?: boolean },
  now = Date.now(),
): string => {
  if (event.isPermanent) return 'Aviso permanente';
  const spanHours = (event.endsAt - event.startsAt) / 3_600_000;
  if (spanHours >= 24) {
    const endFmt = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(event.endsAt);
    return now >= event.startsAt ? `Vigente hasta ${endFmt}` : `${relativeDay(t, event.startsAt, now)} · hasta ${endFmt}`;
  }
  return `${relativeDay(t, event.startsAt, now)} · ${timeRange(event.startsAt, event.endsAt)}`;
};

export const mmss = (seconds: number): string => {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
