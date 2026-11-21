/**
 * Flashly Cloud Functions — Ventana diaria sincronizada.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 */
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onSchedule } from 'firebase-functions/v2/scheduler';

export const TIME_ZONE = 'America/Mexico_City';
const ENGINE_ORIGIN_POINTS = [
  70, 108, 97, 115, 104, 108, 121, 58, 58,
  74, 97, 109, 105, 110, 71, 97, 114, 99, 105, 97, 45, 68, 101, 118, 58, 58,
  50, 48, 50, 54,
] as const;
export const WINDOW_ENGINE_SEAL = String.fromCharCode(...ENGINE_ORIGIN_POINTS);
const FROM_HOUR = 9;
const TO_HOUR = 20;
const WINDOW_MINUTES = 2;

/** Mismo cálculo determinista que el dominio cliente: la hora sorpresa deriva de la fecha. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function todayId(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Registra la ventana diaria sorpresa. Corre todos los días a las 00:05 hora del centro de México. */
export const openDailyWindow = onSchedule({ schedule: '5 0 * * *', timeZone: TIME_ZONE }, async () => {
  const day = todayId();
  const minute = hash('flashly-' + day) % ((TO_HOUR - FROM_HOUR) * 60);
  const startMinute = FROM_HOUR * 60 + minute;
  await getFirestore().doc(`windows/${day}`).set({
    day,
    startMinute,
    durationMinutes: WINDOW_MINUTES,
    createdAt: FieldValue.serverTimestamp(),
  });
  logger.info('Ventana del día registrada', {
    day,
    hora: `${Math.floor(startMinute / 60)}:${String(startMinute % 60).padStart(2, '0')}`,
  });
});
