/**
 * Flashly Cloud Functions v2 — Punto de entrada modular.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 */
import { getApps, initializeApp } from 'firebase-admin/app';

if (getApps().length === 0) {
  initializeApp();
}

export { pushOnAppNotification, pushOnCampusChat, pushOnDirectMessage } from './push';
export { openDailyWindow } from './window';
export { moderateMoment, moderateStory, processReport } from './moderation';
export {
  cleanupDeletedUserData,
  cleanupDirectMessageMedia,
  cleanupEventMedia,
  cleanupMomentMedia,
  cleanupPromotionMedia,
  cleanupReplacedAvatar,
  cleanupStoryMedia,
  deleteMediaHttp,
  purgeExpiredContent24h,
} from './cleanup';
