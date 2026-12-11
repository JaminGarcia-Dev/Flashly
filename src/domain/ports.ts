import type { AcademicComment, AcademicPost, NewAcademicComment, NewAcademicPost, UtsvCareer } from './academic-support';
import type { ChatMessage, NewChatMessage } from './chat-message';
import type { Classmate } from './classmate';
import type { DirectConversation, DirectMessage } from './direct-message';
import type { CampusEvent, NewCampusEvent } from './event';
import type { FeedbackStatus, FeedbackSubmission, NewFeedbackSubmission } from './feedback';
import type { Moment, MomentComment, NewMoment, NewMomentComment, ReactionType } from './moment';
import type { AppNotification, NewAppNotification, NotificationPrefs } from './notification';
import type { NewPromotion, Promotion } from './promotion';
import type { NewStory, NewStoryComment, Story, StoryComment, StoryReactionType } from './story';
import type { SignInInput, SignUpInput, Student } from './student';

/**
 * Puertos (interfaces) que el dominio y la aplicación necesitan.
 * La infraestructura los implementa: Firebase, Cloudinary, Expo o almacenamiento local.
 * Todo lo que cambia en vivo se expone como suscripción (observe/subscribe) para la UI en tiempo real.
 */
export type Unsubscribe = () => void;
export type ErrorListener = (error: Error) => void;

export type ProfileUpdate = Partial<
  Pick<
    Student,
    | 'name'
    | 'bio'
    | 'group'
    | 'photoUrl'
    | 'avatarFrame'
    | 'bannerTheme'
    | 'moodStatus'
    | 'career'
    | 'semester'
    | 'pronouns'
    | 'featuredBadge'
    | 'favoriteReaction'
    | 'profileNote'
    | 'profileNoteUpdatedAt'
    | 'profileSong'
    | 'socialLinks'
    | 'pinnedMoments'
    | 'interests'
    | 'cardStyle'
    | 'showStreakBuddy'
    | 'publishedDays'
    | 'expoPushToken'
  >
>;

export interface AuthGateway {
  /** Emite el estudiante con su perfil actualizado cada vez que cambia (o null sin sesión). */
  observe(listener: (student: Student | null) => void): Unsubscribe;
  signIn(input: SignInInput): Promise<void>;
  signUp(input: SignUpInput): Promise<Student>;
  signOut(): Promise<void>;
  refreshVerification(): Promise<boolean>;
  resendVerification(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  updateProfile(data: ProfileUpdate): Promise<void>;
  /** Sincroniza las preferencias de notificación en el documento privado del usuario para push remoto. */
  saveNotificationPrefs?(prefs: NotificationPrefs): Promise<void>;
  deleteAccount?(): Promise<void>;
}

export interface MomentRepository {
  hasPublished(day: string, uid: string): Promise<boolean>;
  save(moment: NewMoment): Promise<void>;
  /** Tu propio momento del día (null si aún no publicas). */
  observeOwn(day: string, uid: string, onChange: (moment: Moment | null) => void, onError: ErrorListener): Unsubscribe;
  observeDay(day: string, windowStart: number, onChange: (moments: Moment[]) => void, onError: ErrorListener): Unsubscribe;
  toggleLike(moment: Moment, uid: string, reaction?: ReactionType): Promise<void>;
  delete(momentId: string): Promise<void>;
  observeComments(momentId: string, onChange: (comments: MomentComment[]) => void, onError: ErrorListener): Unsubscribe;
  addComment(momentId: string, comment: NewMomentComment): Promise<void>;
  deleteComment(momentId: string, commentId: string): Promise<void>;
  getPublishedDays?(uid: string, days: string[]): Promise<string[]>;
}

export interface StoryRepository {
  /** Historias activas (últimas 24 horas) de todo el campus. */
  observeActive(onChange: (stories: Story[]) => void, onError: ErrorListener): Unsubscribe;
  publish(story: NewStory): Promise<void>;
  markViewed(storyId: string, uid: string): Promise<void>;
  toggleReaction(story: Story, uid: string, reaction: StoryReactionType): Promise<void>;
  observeComments(storyId: string, onChange: (comments: StoryComment[]) => void, onError: ErrorListener): Unsubscribe;
  addComment(storyId: string, comment: NewStoryComment): Promise<void>;
  deleteComment(storyId: string, commentId: string): Promise<void>;
  syncCommentsCount?(storyId: string, count: number): Promise<void>;
  delete(storyId: string): Promise<void>;
}

export interface NotificationRepository {
  /** Escucha notificaciones de actividad del usuario, su carrera y anuncios escolares. */
  observeForUser(
    uid: string,
    career: UtsvCareer | undefined,
    onChange: (notifications: AppNotification[]) => void,
    onError: ErrorListener,
  ): Unsubscribe;
  create(notification: NewAppNotification): Promise<void>;
  remove?(notificationId: string): Promise<void>;
}

export interface AcademicSupportRepository {
  observePosts(onChange: (posts: AcademicPost[]) => void, onError: ErrorListener): Unsubscribe;
  createPost(post: NewAcademicPost): Promise<string | void>;
  solvePost?(postId: string, helperId?: string): Promise<void>;
  deletePost(postId: string): Promise<void>;
  toggleLike(postId: string, uid: string, liked: boolean): Promise<void>;
  observeComments(postId: string, onChange: (comments: AcademicComment[]) => void, onError: ErrorListener): Unsubscribe;
  addComment(postId: string, comment: NewAcademicComment): Promise<void>;
  deleteComment(postId: string, commentId: string): Promise<void>;
}

export interface DirectMessageRepository {
  observeConversations(uid: string, onChange: (conversations: DirectConversation[]) => void, onError: ErrorListener): Unsubscribe;
  observeMessages(chatId: string, onChange: (messages: DirectMessage[]) => void, onError: ErrorListener): Unsubscribe;
  loadOlderMessages?(chatId: string, beforeCreatedAt: number, pageSize?: number, beforeMessageId?: string): Promise<DirectMessage[]>;
  sendMessage(chatId: string, message: DirectMessage, peerMeta: { uid: string; name: string; avatar?: string; group?: string }, senderMeta: { uid: string; name: string; avatar?: string; group?: string }): Promise<void>;
  editMessage(chatId: string, messageId: string, text: string): Promise<void>;
  deleteMessage(chatId: string, messageId: string): Promise<void>;
}

export type PhotoTarget = {
  folder: string;
  name: string;
  fileName?: string;
  mimeType?: string;
  webFile?: Blob;
  maxBytes?: number;
};
export type MediaKind = 'image' | 'audio' | 'video' | 'file';

export interface PhotoStorage {
  /** Sube una foto local y devuelve la URL pública. */
  upload(localUri: string, target: PhotoTarget): Promise<string>;
  /** Sube un archivo multimedia (imagen, audio, video o archivo) y devuelve la URL pública. */
  uploadMedia?(localUri: string, target: PhotoTarget, kind: MediaKind): Promise<string>;
  /** Solicita eliminar un archivo remoto por su URL pública cuando exista respaldo del servidor. */
  deleteByUrl?(url: string): Promise<void>;
}

export interface PhotoCompressor {
  compress(localUri: string, maxWidth: number): Promise<string>;
}

export type PickedImageAsset = {
  uri: string;
  mimeType?: string;
  fileName?: string;
  webFile?: Blob;
  width?: number;
  height?: number;
};

export interface ImagePicker {
  /** Abre la galería con recorte; devuelve la ruta local o null si la persona cancela. */
  pickImage(options: { aspect: [number, number]; circular?: boolean }): Promise<string | null>;
  /** Abre la galería conservando archivo y tipo MIME (necesario para GIF animados y archivos Web). */
  pickImageAsset?(options: { aspect?: [number, number]; circular?: boolean; allowEditing?: boolean }): Promise<PickedImageAsset | null>;
}

export interface KeyValueStore {
  get<T>(key: string, fallback: T): Promise<T>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface CampusDirectory {
  observe(onChange: (people: Classmate[]) => void, onError: ErrorListener): Unsubscribe;
}

export interface SocialGraph {
  observeFollowing(uid: string, onChange: (ids: string[]) => void): Unsubscribe;
  observeFollowers(uid: string, onChange: (count: number) => void): Unsubscribe;
  setFollowing(uid: string, targetId: string, follow: boolean): Promise<void>;
  /** Lista en tiempo real de usuarios bloqueados por el usuario actual. */
  observeBlocked?(uid: string, onChange: (ids: string[]) => void): Unsubscribe;
  /** Bloquea o desbloquea a otro usuario de forma persistente. */
  setBlocked?(uid: string, targetId: string, blocked: boolean): Promise<void>;
}

export interface EventRepository {
  /** Eventos que aún no terminan, en tiempo real. */
  observeUpcoming(onChange: (events: CampusEvent[]) => void, onError: ErrorListener): Unsubscribe;
  create(event: NewCampusEvent): Promise<string | void>;
  remove(eventId: string): Promise<void>;
}

export interface PromotionRepository {
  /** Convenios y promociones vigentes en tiempo real. */
  observeActive(onChange: (promotions: Promotion[]) => void, onError: ErrorListener): Unsubscribe;
  create(promotion: NewPromotion): Promise<void>;
  remove(promotionId: string, removedBy?: string): Promise<void>;
}

export interface ChatRepository {
  /** Mensajes más recientes primero. */
  subscribe(onChange: (messages: ChatMessage[]) => void, onError: ErrorListener): Unsubscribe;
  send(message: NewChatMessage): Promise<void>;
  remove(messageId: string): Promise<void>;
}

export type ReportKind = 'moment' | 'message' | 'story';
export type ReportStatus = 'pending' | 'removed' | 'dismissed';

export type ContentReport = {
  id: string;
  kind: ReportKind;
  targetId: string;
  authorId: string;
  reportedBy: string;
  createdAt: number;
  status: ReportStatus;
  resolvedBy?: string;
  resolvedAt?: number;
};

export type ReportInput = { kind: ReportKind; targetId: string; authorId: string; reportedBy: string };

export interface ReportRepository {
  report(input: ReportInput): Promise<void>;
  observeReports?(onChange: (reports: ContentReport[]) => void, onError: ErrorListener): Unsubscribe;
  resolveReport?(reportId: string, status: Exclude<ReportStatus, 'pending'>, resolvedBy: string): Promise<void>;
  deleteReport?(reportId: string): Promise<void>;
}

export interface FeedbackRepository {
  observeOwn(uid: string, onChange: (items: FeedbackSubmission[]) => void, onError: ErrorListener): Unsubscribe;
  observeAll(onChange: (items: FeedbackSubmission[]) => void, onError: ErrorListener): Unsubscribe;
  submit(item: NewFeedbackSubmission): Promise<string>;
  reply(feedbackId: string, replyText: string, adminName: string, status?: FeedbackStatus): Promise<void>;
  remove(feedbackId: string): Promise<void>;
}

export type NotificationContent = { title: string; body: string };

export interface ReminderScheduler {
  hasPermission(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  /** Programa el aviso sorpresa de los próximos días (reemplaza los anteriores). */
  scheduleDailyFlash(content: NotificationContent, days?: number): Promise<void>;
  cancelDailyFlash(): Promise<void>;
  remindIn(seconds: number, content: NotificationContent): Promise<void>;
  /** Aviso único en una fecha exacta; el id permite cancelarlo después. */
  scheduleAt(id: string, at: number, content: NotificationContent): Promise<void>;
  cancel(id: string): Promise<void>;
  /** Muestra una notificación del sistema inmediata (sonido y banner) cuando ocurre un evento en vivo. */
  notifyNow(content: NotificationContent, data?: Record<string, unknown>): Promise<void>;
  /** Obtiene el token Expo Push del dispositivo para avisos incluso con la app cerrada. */
  getPushToken?(): Promise<string | null>;
  /** Actualiza el badge numérico del ícono de la app en el sistema operativo. */
  setBadgeCount?(count: number): Promise<void>;
}
