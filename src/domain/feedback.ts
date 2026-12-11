import { z } from 'zod';

/**
 * Modelo de Dominio: Buzón de Quejas y Sugerencias KISS ("anti-tontos")
 * Diseñado para enviar reportes, quejas o mejoras en 2 toques (categoría + motivo rápido o nota opcional)
 * y recibir respuesta oficial directa del panel Admin en Flashly.
 */

export type FeedbackCategory = 'bug' | 'suggestion' | 'complaint' | 'safety';
export type FeedbackStatus = 'pending' | 'replied' | 'resolved';

export type FeedbackCategoryMeta = {
  id: FeedbackCategory;
  label: string;
  emoji: string;
  hint: string;
  color: string;
};

export const FEEDBACK_CATEGORIES: Record<FeedbackCategory, FeedbackCategoryMeta> = {
  bug: {
    id: 'bug',
    label: 'Algo falló',
    emoji: '🐛',
    hint: 'Botón, pantalla o carga lenta',
    color: '#EF4444',
  },
  suggestion: {
    id: 'suggestion',
    label: 'Sugerencia',
    emoji: '💡',
    hint: 'Idea o función nueva para UTSV',
    color: '#0066FF',
  },
  complaint: {
    id: 'complaint',
    label: 'Queja',
    emoji: '📢',
    hint: 'Algo que debemos corregir pronto',
    color: '#F59E0B',
  },
  safety: {
    id: 'safety',
    label: 'Privacidad',
    emoji: '🛡️',
    hint: 'Seguridad, acoso o datos',
    color: '#10B981',
  },
};

export const FEEDBACK_CATEGORY_IDS = Object.keys(FEEDBACK_CATEGORIES) as [FeedbackCategory, ...FeedbackCategory[]];

/** Opciones listas para enviar con un solo toque sin necesidad de redactar texto largo. */
export const FEEDBACK_QUICK_PRESETS: Record<FeedbackCategory, readonly string[]> = {
  bug: [
    'La pantalla o botones no se ven bien en mi celular',
    'No me llegaron o no se actualizaron las notificaciones',
    'Una función se queda cargando o no guarda cambios',
  ],
  suggestion: [
    'Agregar más horarios, guías o recursos de mi carrera',
    'Mejorar filtros de eventos, chat o Apoyo Escolar',
    'Nueva opción de accesibilidad o personalización',
  ],
  complaint: [
    'Un aviso o evento del campus tiene información desactualizada',
    'Contenido fuera de lugar o spam en la comunidad',
    'Experiencia confusa en alguna pantalla de la app',
  ],
  safety: [
    'Quiero reportar una conducta irrespetuosa o acoso',
    'Preocupación sobre privacidad de mi perfil o datos',
    'Solicito revisión urgente de seguridad en una publicación',
  ],
};

/** Respuestas rápidas listas para el Administrador desde el panel Buzón. */
export const ADMIN_QUICK_REPLIES: readonly string[] = [
  '¡Gracias! Ya recibimos tu reporte y el equipo lo está revisando.',
  '¡Listo! Ya aplicamos el ajuste en esta actualización de Flashly.',
  'Excelente idea. La anotamos para incluirla en las próximas mejoras.',
  'Tu reporte de privacidad ya fue atendido por moderación UTSV.',
];

export type FeedbackSubmission = {
  id: string;
  category: FeedbackCategory;
  presetTopic?: string;
  message: string;
  authorId: string;
  authorName: string;
  authorCareer?: string;
  authorSemester?: string;
  status: FeedbackStatus;
  createdAt: number;
  adminReply?: string;
  repliedBy?: string;
  repliedAt?: number;
};

export type NewFeedbackSubmission = Pick<
  FeedbackSubmission,
  'category' | 'presetTopic' | 'message' | 'authorId' | 'authorName' | 'authorCareer' | 'authorSemester'
>;

export const feedbackDraftSchema = z
  .object({
    category: z.enum(FEEDBACK_CATEGORY_IDS),
    presetTopic: z.string().trim().max(120).optional(),
    message: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  })
  .refine(
    (v) => Boolean(v.presetTopic?.trim()) || v.message.trim().length >= 4,
    'Elige una opción rápida o escribe al menos 4 caracteres.',
  );

export const countPendingFeedback = (items: readonly Pick<FeedbackSubmission, 'status'>[]): number =>
  items.filter((item) => item.status === 'pending').length;

export const formatFeedbackSummaryText = (item: Pick<FeedbackSubmission, 'presetTopic' | 'message'>): string => {
  const topic = item.presetTopic?.trim();
  const msg = item.message.trim();
  if (topic && msg) return `${topic} — ${msg}`;
  return topic || msg || 'Sin detalle adicional';
};
