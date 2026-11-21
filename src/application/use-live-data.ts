import { useEffect } from 'react';

import { matchCareerFromGroup } from '@/domain/academic-support';
import { services } from '@/infrastructure/container';

import { useAcademic } from './academic-store';
import { useChat } from './chat-store';
import { useDirectMessages } from './direct-messages-store';
import { useDirectory } from './directory-store';
import { useEventReminders } from './event-reminders-store';
import { useEvents } from './events-store';
import { useFeed } from './feed-store';
import { startLiveSystemAlerts } from './live-alerts';
import { useNotifications } from './notifications-store';
import { usePreferences } from './preferences-store';
import { usePromotions } from './promotions-store';
import { useSession } from './session-store';
import { useStories } from './stories-store';
import { useStreak } from './streak-store';
import { useFlashWindow } from './use-flash-window';
import { useReminders } from './use-reminders';

/**
 * Abre una sola vez las suscripciones en tiempo real de la sesión (feed, chat, mensajes directos,
 * eventos, personas, historias, apoyo escolar y notificaciones) y sincroniza alertas del dispositivo.
 */
export const useLiveData = (uid: string) => {
  const { window } = useFlashWindow(30_000);
  const studentCareer = useSession((s) => s.student?.career ?? matchCareerFromGroup(s.student?.group));
  const studentPublishedDays = useSession((s) => s.student?.publishedDays);
  const savedPushToken = useSession((s) => s.student?.expoPushToken);
  const prefsHydrated = usePreferences((s) => s.hydrated);

  useEffect(() => useChat.getState().start(uid), [uid]);
  useEffect(() => useDirectMessages.getState().start(uid), [uid]);
  useEffect(() => useDirectory.getState().start(uid), [uid]);
  useEffect(() => useEvents.getState().start(), []);
  useEffect(() => usePromotions.getState().start(), []);
  useEffect(() => useStories.getState().start(), []);
  useEffect(() => useAcademic.getState().start(), []);
  useEffect(() => useNotifications.getState().start(uid, studentCareer), [uid, studentCareer]);
  useEffect(() => useFeed.getState().start(uid, window.id, window.start), [uid, window.id, window.start]);
  useEffect(() => startLiveSystemAlerts(uid), [uid]);
  useEffect(() => {
    void useStreak.getState().hydrate(uid, studentPublishedDays);
  }, [uid, studentPublishedDays]);

  useEffect(() => {
    if (!prefsHydrated) return;
    void services.auth.saveNotificationPrefs?.(usePreferences.getState().notificationPrefs);
  }, [uid, prefsHydrated]);

  useEffect(() => {
    useReminders
      .getState()
      .autoSetup()
      .then(async () => {
        const token = await services.reminders.getPushToken?.();
        if (token && token !== savedPushToken) {
          await useSession.getState().updateProfile({ expoPushToken: token }).catch(() => undefined);
        }
      })
      .catch(() => undefined);
    useEventReminders.getState().hydrate().catch(() => undefined);
  }, [uid, savedPushToken]);
};
