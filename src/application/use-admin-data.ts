import { useEffect, useState } from 'react';

import type { FeedbackStatus, FeedbackSubmission } from '@/domain/feedback';
import type { Moment } from '@/domain/moment';
import type { ContentReport, ReportStatus } from '@/domain/ports';
import { services } from '@/infrastructure/container';

import { useFeed } from './feed-store';
import { useFlashWindow } from './use-flash-window';

/**
 * Suscripción exclusiva del Panel de Admin:
 * - Lee los reportes de moderación (`reports`) en tiempo real.
 * - Si el administrador aún no ha publicado hoy, carga también los momentos del día
 *   para poder moderarlos sin bloquearse por la regla de feed de estudiantes.
 */
export const useAdminData = (isAdmin: boolean) => {
  const { window } = useFlashWindow(30_000);
  const feedMoments = useFeed((s) => s.moments);
  const feedLoaded = useFeed((s) => s.feedLoaded);
  const canObserveReports = isAdmin && typeof services.reports.observeReports === 'function';
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [reportsLoadedState, setReportsLoadedState] = useState(false);
  const [adminMoments, setAdminMoments] = useState<Moment[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackSubmission[]>([]);

  useEffect(() => {
    if (!canObserveReports || !services.reports.observeReports) return;
    const stop = services.reports.observeReports(
      (list) => {
        setReports(list);
        setReportsLoadedState(true);
      },
      () => setReportsLoadedState(true),
    );
    return stop;
  }, [canObserveReports]);

  const reportsLoaded = !canObserveReports || reportsLoadedState;

  useEffect(() => {
    if (!isAdmin) return;
    return services.feedback.observeAll(setFeedbacks, () => undefined);
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || feedLoaded) return;
    const stop = services.moments.observeDay(
      window.id,
      window.start,
      (list) => setAdminMoments(list),
      () => undefined,
    );
    return stop;
  }, [isAdmin, feedLoaded, window.id, window.start]);

  const resolveReport = async (reportId: string, status: Exclude<ReportStatus, 'pending'>, adminUid: string) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status, resolvedBy: adminUid, resolvedAt: Date.now() } : r)),
    );
    await services.reports.resolveReport?.(reportId, status, adminUid);
  };

  const deleteReport = async (reportId: string) => {
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    await services.reports.deleteReport?.(reportId);
  };

  const removeAdminMoment = async (moment: Moment) => {
    setAdminMoments((prev) => prev.filter((m) => m.id !== moment.id));
    await useFeed.getState().remove(moment);
  };

  const replyFeedback = async (
    item: FeedbackSubmission,
    replyText: string,
    adminName: string,
    status: FeedbackStatus = 'replied',
  ) => {
    setFeedbacks((prev) =>
      prev.map((f) =>
        f.id === item.id
          ? { ...f, adminReply: replyText, repliedBy: adminName, repliedAt: Date.now(), status }
          : f,
      ),
    );
    await services.feedback.reply(item.id, replyText, adminName, status);
  };

  const deleteFeedback = async (feedbackId: string) => {
    setFeedbacks((prev) => prev.filter((f) => f.id !== feedbackId));
    await services.feedback.remove(feedbackId);
  };

  return {
    reports,
    reportsLoaded,
    moments: feedLoaded ? feedMoments : adminMoments,
    feedbacks,
    resolveReport,
    deleteReport,
    removeAdminMoment,
    replyFeedback,
    deleteFeedback,
  };
};
