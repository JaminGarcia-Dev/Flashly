/**
 * Sistema de Moderación Comunitaria de Flashly
 * Regla de negocio: Al acumular 3 reportes únicos verificados, la publicación se pone
 * automáticamente en cuarentena (oculta de los feeds públicos) y se canaliza
 * directamente a la cola de moderación del panel administrativo.
 */

export const REPORT_QUARANTINE_THRESHOLD = 3;

export type ModerationStatus = 'active' | 'quarantined' | 'removed' | 'cleared';

export type ReportTicket = {
  id: string;
  targetId: string;
  targetType: 'moment' | 'comment' | 'academic_post' | 'chat_message';
  reporterIds: string[];
  reason: string;
  status: ModerationStatus;
  createdAt: number;
  reviewedBy?: string;
  reviewedAt?: number;
};

/**
 * Evalúa si un contenido debe entrar en cuarentena automática.
 */
export const shouldQuarantine = (reportCount: number): boolean => {
  return reportCount >= REPORT_QUARANTINE_THRESHOLD;
};

/**
 * Filtra contenidos seguros para el feed de los estudiantes,
 * excluyendo cualquier publicación en cuarentena o eliminada.
 */
export const filterSafeContent = <T extends { quarantined?: boolean; reports?: string[] }>(
  items: T[],
  currentUserId?: string
): T[] => {
  return items.filter((item) => {
    // Si el usuario actual ya reportó esta publicación, no se la mostramos
    if (currentUserId && item.reports?.includes(currentUserId)) {
      return false;
    }
    // Si ya alcanzó el umbral o está marcado en cuarentena
    if (item.quarantined || shouldQuarantine(item.reports?.length ?? 0)) {
      return false;
    }
    return true;
  });
};
