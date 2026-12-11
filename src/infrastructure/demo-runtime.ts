import { dayId } from '@/domain/flash-window';
import { momentId, type Moment } from '@/domain/moment';
import type { AuthGateway, PhotoCompressor, ImagePicker, ProfileUpdate, ReminderScheduler, Unsubscribe } from '@/domain/ports';
import type { SignInInput, SignUpInput, Student } from '@/domain/student';

import type { Services } from './container';
import { demoMoments } from './local/demo-content';
import { LocalAcademicRepository } from './local/local-academic-repository';
import { LocalCampusDirectory } from './local/local-campus-directory';
import { LocalChangeNotifier } from './local/local-change-notifier';
import { LocalChatRepository } from './local/local-chat-repository';
import { LocalDirectMessageRepository } from './local/local-direct-message-repository';
import { LocalEventRepository } from './local/local-event-repository';
import { LocalFeedbackRepository } from './local/local-feedback-repository';
import { LocalMomentRepository } from './local/local-moment-repository';
import { LocalNotificationRepository } from './local/local-notification-repository';
import { LocalPhotoStorage } from './local/local-photo-storage';
import { LocalPromotionRepository } from './local/local-promotion-repository';
import { LocalReportRepository } from './local/local-report-repository';
import { LocalSocialGraph } from './local/local-social-graph';
import { LocalStoryRepository } from './local/local-story-repository';
import { MemoryKeyValueStore } from './local/memory-kv-store';

export const DEMO_VISITOR_UID = 'demo-visitor-utsv';

export const createDemoVisitorStudent = (): Student => ({
  uid: DEMO_VISITOR_UID,
  email: 'demo.expo@alumnos.utsv.edu.mx',
  name: 'Visitante Expo UTSV',
  group: '5-A · Software',
  career: 'ti-software',
  semester: '5°',
  pronouns: 'Él',
  bio: 'Cuenta interactiva de demostración — prueba cualquier función sin guardar cambios en la nube.',
  moodStatus: 'En el Congreso UTSV',
  interests: ['Programación', 'Café', 'IA & Robótica'],
  verified: true,
  isAdmin: true,
  featuredBadge: 'Expo Demo',
  showStreakBuddy: true,
  publishedDays: [dayId()],
});

class DemoAuthGateway implements AuthGateway {
  private student: Student | null = createDemoVisitorStudent();
  private readonly changes = new LocalChangeNotifier();

  observe(onChange: (student: Student | null) => void): Unsubscribe {
    onChange(this.student);
    return this.changes.subscribe(() => onChange(this.student));
  }

  async signIn(_input: SignInInput): Promise<void> {
    this.student = createDemoVisitorStudent();
    this.changes.notify();
  }

  async signUp(_input: SignUpInput): Promise<Student> {
    this.student = createDemoVisitorStudent();
    this.changes.notify();
    return this.student;
  }

  async signOut(): Promise<void> {
    this.student = null;
    this.changes.notify();
  }

  async refreshVerification(): Promise<boolean> {
    return true;
  }

  async resendVerification(): Promise<void> {
    return;
  }

  async sendPasswordReset(): Promise<void> {
    return;
  }

  async updateProfile(data: ProfileUpdate): Promise<void> {
    if (!this.student) return;
    const clean = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
    this.student = { ...this.student, ...clean };
    this.changes.notify();
  }

  async deleteAccount(): Promise<void> {
    this.student = null;
    this.changes.notify();
  }
}

/**
 * Crea un entorno completo aislado y puramente en memoria para que visitantes del QR
 * prueben Flashly libremente sin afectar Firebase, Cloudinary ni AsyncStorage real.
 */
export const createEphemeralDemoServices = (device: {
  compressor: PhotoCompressor;
  picker: ImagePicker;
  reminders: ReminderScheduler;
}): { services: Services; initialStudent: Student } => {
  const memoryStore = new MemoryKeyValueStore();
  const today = dayId();
  const initialStudent = createDemoVisitorStudent();

  const starterMoment: Moment = {
    id: momentId(today, initialStudent.uid),
    authorId: initialStudent.uid,
    authorName: initialStudent.name,
    authorGroup: initialStudent.group,
    back: require('@/assets/demo/back0.png'),
    front: require('@/assets/demo/front1.png'),
    caption: 'Explorando Flashly en modo demostración',
    location: 'Auditorio UTSV',
    createdAt: Date.now() - 12 * 60_000,
    late: false,
    likes: ['demo-sofia', 'demo-luis'],
  };

  void memoryStore.set(`flashly.local.moments.${today}`, [starterMoment]);
  void memoryStore.set('flashly.local.following', ['demo-sofia', 'demo-luis', 'demo-mariana']);

  const events = new LocalEventRepository();
  void events.create({
    title: 'Aviso: Bienvenido al Campus Flashly UTSV',
    description: 'Explora los avisos escolares, apoyo académico, promociones y comunidad en tiempo real.',
    location: 'Campus UTSV',
    kind: 'aviso',
    isPermanent: true,
    startsAt: Date.now() - 3_600_000,
    endsAt: Date.now() + 365 * 86_400_000,
    createdBy: initialStudent.uid,
  });

  return {
    initialStudent,
    services: {
      mode: 'demo',
      photoProvider: 'local',
      store: memoryStore,
      compressor: device.compressor,
      picker: device.picker,
      reminders: device.reminders,
      auth: new DemoAuthGateway(),
      moments: new LocalMomentRepository(memoryStore, demoMoments),
      photos: new LocalPhotoStorage(),
      directory: new LocalCampusDirectory(),
      social: new LocalSocialGraph(memoryStore),
      events,
      promotions: new LocalPromotionRepository(),
      chat: new LocalChatRepository(),
      reports: new LocalReportRepository([
        {
          id: 'demo-rep-1',
          kind: 'moment',
          targetId: 'demo-1',
          authorId: 'demo-luis',
          reportedBy: 'demo-sofia',
          createdAt: Date.now() - 18 * 60_000,
          status: 'pending',
        },
      ]),
      stories: new LocalStoryRepository(memoryStore),
      notifications: new LocalNotificationRepository(memoryStore),
      academic: new LocalAcademicRepository(memoryStore),
      directMessages: new LocalDirectMessageRepository(memoryStore),
      feedback: new LocalFeedbackRepository(memoryStore, [
        {
          id: 'demo-fb-1',
          category: 'suggestion',
          presetTopic: 'Mejorar filtros de eventos, chat o Apoyo Escolar',
          message: 'Me encantaría filtrar eventos por carrera y cuatrimestre desde Descubrir.',
          authorId: initialStudent.uid,
          authorName: initialStudent.name,
          authorCareer: 'TI e Innovación',
          authorSemester: '5°',
          status: 'replied',
          createdAt: Date.now() - 3 * 3_600_000,
          adminReply: '¡Listo! Ya incluimos filtros de carrera y cuatrimestre (1° a 10°) en esta versión.',
          repliedBy: 'Coordinación UTSV',
          repliedAt: Date.now() - 30 * 60_000,
        },
        {
          id: 'demo-fb-2',
          category: 'bug',
          presetTopic: 'No me llegaron o no se actualizaron las notificaciones',
          message: '¿Las notificaciones de mensajes vistos se limpian solas?',
          authorId: 'demo-sofia',
          authorName: 'Sofía Hernández',
          authorCareer: 'TI e Innovación',
          authorSemester: '5°',
          status: 'pending',
          createdAt: Date.now() - 25 * 60_000,
        },
      ]),
    },
  };
};
