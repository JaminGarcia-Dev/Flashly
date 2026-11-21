import { dayId } from './flash-window';

export type StreakIcon = 'crown' | 'rocket' | 'bolt' | 'flame' | 'spark';

export type StreakTier = {
  minDays: number;
  label: string;
  icon: StreakIcon;
  color: string;
};

export const STREAK_TIERS: StreakTier[] = [
  { minDays: 30, label: 'Leyenda UTSV', icon: 'crown', color: '#D4FF00' },
  { minDays: 14, label: 'Imparable', icon: 'rocket', color: '#00E599' },
  { minDays: 7, label: 'En Llamas', icon: 'bolt', color: '#0066FF' },
  { minDays: 3, label: 'En Racha', icon: 'flame', color: '#FF385C' },
  { minDays: 1, label: 'Iniciando', icon: 'spark', color: '#A1A1AA' },
];

export type StreakInfo = {
  count: number;
  longest: number;
  tier: StreakTier;
  postedToday: boolean;
  label: string;
};

const DAY_ID_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Devuelve los últimos `count` identificadores de día en orden descendente (hoy hacia atrás). */
export const recentDayIds = (count = 30, referenceDate = new Date()): string[] => {
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - i);
    days.push(dayId(d));
  }
  return days;
};

/** Combina, depura y ordena múltiples fuentes de días publicados manteniendo un límite reciente. */
export const mergePublishedDays = (sources: (string[] | undefined)[], maxDays = 90): string[] => {
  const unique = new Set<string>();
  for (const list of sources) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item === 'string' && DAY_ID_PATTERN.test(item)) {
        unique.add(item);
      }
    }
  }
  return Array.from(unique).sort().slice(-maxDays);
};

/**
 * Calcula la racha consecutiva de publicaciones diarias de un estudiante.
 * Respeta días consecutivos hacia atrás desde hoy (o ayer si hoy la ventana sigue abierta).
 * Con `weeklyFreeze: true` (Flashly Pro Legend), tolera 1 día saltado cada 7 días sin romper la racha.
 */
export const calculateStreak = (
  publishedDays: string[],
  referenceDate = new Date(),
  options?: { weeklyFreeze?: boolean },
): StreakInfo => {
  const uniqueDays = Array.from(new Set(publishedDays)).sort().reverse();
  const today = dayId(referenceDate);

  const yesterdayDate = new Date(referenceDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = dayId(yesterdayDate);

  const twoDaysAgoDate = new Date(referenceDate);
  twoDaysAgoDate.setDate(twoDaysAgoDate.getDate() - 2);
  const twoDaysAgo = dayId(twoDaysAgoDate);

  const weeklyFreeze = options?.weeklyFreeze === true;
  const postedToday = uniqueDays.includes(today);
  const postedYesterday = uniqueDays.includes(yesterday);
  const postedTwoDaysAgo = weeklyFreeze && uniqueDays.includes(twoDaysAgo);

  if (!postedToday && !postedYesterday && !postedTwoDaysAgo) {
    return {
      count: 0,
      longest: uniqueDays.length > 0 ? 1 : 0,
      tier: STREAK_TIERS[STREAK_TIERS.length - 1],
      postedToday: false,
      label: 'Sin racha',
    };
  }

  // Contar días publicados hacia atrás (permitiendo máximo 1 día libre cada 7 días si weeklyFreeze está activo)
  let count = 0;
  let freezeCooldown = 0;
  const startDate = postedToday ? referenceDate : postedYesterday ? yesterdayDate : twoDaysAgoDate;
  const checkDate = new Date(startDate);
  if (!postedToday && !postedYesterday && postedTwoDaysAgo) {
    freezeCooldown = 6;
  }

  while (true) {
    const id = dayId(checkDate);
    if (uniqueDays.includes(id)) {
      count += 1;
      if (freezeCooldown > 0) freezeCooldown -= 1;
      checkDate.setDate(checkDate.getDate() - 1);
      continue;
    }
    if (weeklyFreeze && freezeCooldown === 0) {
      const prevDate = new Date(checkDate);
      prevDate.setDate(prevDate.getDate() - 1);
      if (uniqueDays.includes(dayId(prevDate))) {
        freezeCooldown = 6;
        checkDate.setDate(checkDate.getDate() - 1);
        continue;
      }
    }
    break;
  }

  const tier = STREAK_TIERS.find((t) => count >= t.minDays) ?? STREAK_TIERS[STREAK_TIERS.length - 1];

  return {
    count,
    longest: Math.max(count, 1),
    tier,
    postedToday,
    label: `${count} ${count === 1 ? 'día' : 'días'} · ${tier.label}`,
  };
};
