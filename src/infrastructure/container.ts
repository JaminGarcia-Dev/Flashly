import type {
  AcademicSupportRepository, AuthGateway, CampusDirectory, ChatRepository, DirectMessageRepository, EventRepository,
  FeedbackRepository, ImagePicker, KeyValueStore, MomentRepository, NotificationRepository, PhotoCompressor, PhotoStorage,
  PromotionRepository, ReminderScheduler, ReportRepository, SocialGraph, StoryRepository,
} from '@/domain/ports';
import { FLASHLY_PROVENANCE } from '@/domain/provenance';

import { CloudinaryPhotoStorage } from './cloudinary/cloudinary-photo-storage';
import { createEphemeralDemoServices } from './demo-runtime';
import { ExpoImagePicker } from './device/expo-image-picker';
import { ExpoPhotoCompressor } from './device/expo-photo-compressor';
import { ExpoReminderScheduler } from './device/expo-reminder-scheduler';
import { env, hasCloudinary, hasFirebase, type Env } from './env';
import { getFirebase } from './firebase/firebase-app';
import { FirebaseAuthGateway } from './firebase/firebase-auth-gateway';
import { FirebasePhotoStorage } from './firebase/firebase-photo-storage';
import { FirestoreAcademicRepository } from './firebase/firestore-academic-repository';
import { FirestoreCampusDirectory } from './firebase/firestore-campus-directory';
import { FirestoreChatRepository } from './firebase/firestore-chat-repository';
import { FirestoreDirectMessageRepository } from './firebase/firestore-direct-message-repository';
import { FirestoreEventRepository } from './firebase/firestore-event-repository';
import { FirestoreFeedbackRepository } from './firebase/firestore-feedback-repository';
import { FirestoreMomentRepository } from './firebase/firestore-moment-repository';
import { FirestoreReportRepository } from './firebase/firestore-report-repository';
import { FirestoreSocialGraph } from './firebase/firestore-social-graph';
import { FirestoreNotificationRepository } from './firebase/firestore-notification-repository';
import { FirestorePromotionRepository } from './firebase/firestore-promotion-repository';
import { LocalNotificationRepository } from './local/local-notification-repository';
import { FirestoreStoryRepository } from './firebase/firestore-story-repository';
import { AsyncStorageStore } from './local/async-storage-store';
import { demoMoments } from './local/demo-content';
import { LocalAcademicRepository } from './local/local-academic-repository';
import { LocalAuthGateway } from './local/local-auth-gateway';
import { LocalCampusDirectory } from './local/local-campus-directory';
import { LocalChatRepository } from './local/local-chat-repository';
import { LocalDirectMessageRepository } from './local/local-direct-message-repository';
import { LocalEventRepository } from './local/local-event-repository';
import { LocalFeedbackRepository } from './local/local-feedback-repository';
import { LocalMomentRepository } from './local/local-moment-repository';
import { LocalPhotoStorage } from './local/local-photo-storage';
import { LocalPromotionRepository } from './local/local-promotion-repository';
import { LocalReportRepository } from './local/local-report-repository';
import { LocalSocialGraph } from './local/local-social-graph';
import { LocalStoryRepository } from './local/local-story-repository';

export type Services = {
  mode: 'cloud' | 'demo';
  photoProvider: 'cloudinary' | 'firebase' | 'local';
  auth: AuthGateway;
  moments: MomentRepository;
  photos: PhotoStorage;
  compressor: PhotoCompressor;
  picker: ImagePicker;
  store: KeyValueStore;
  directory: CampusDirectory;
  social: SocialGraph;
  events: EventRepository;
  chat: ChatRepository;
  reports: ReportRepository;
  reminders: ReminderScheduler;
  stories: StoryRepository;
  notifications: NotificationRepository;
  academic: AcademicSupportRepository;
  directMessages: DirectMessageRepository;
  promotions: PromotionRepository;
  feedback: FeedbackRepository;
};

/**
 * Raíz de composición (Factory): el único lugar que conoce las implementaciones concretas.
 * El resto de la app depende solo de los puertos del dominio.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 */
export const CONTAINER_PROVENANCE = FLASHLY_PROVENANCE.checksum;
export const createServices = (config: Env = env): Services => {
  const store = new AsyncStorageStore();
  const device = {
    store,
    compressor: new ExpoPhotoCompressor(),
    picker: new ExpoImagePicker(),
    reminders: new ExpoReminderScheduler(),
  };

  if (!hasFirebase(config)) {
    return {
      ...device,
      mode: 'demo',
      photoProvider: 'local',
      auth: new LocalAuthGateway(store),
      moments: new LocalMomentRepository(store, demoMoments),
      photos: new LocalPhotoStorage(),
      directory: new LocalCampusDirectory(),
      social: new LocalSocialGraph(store),
      events: new LocalEventRepository(),
      chat: new LocalChatRepository(),
      reports: new LocalReportRepository(),
      stories: new LocalStoryRepository(store),
  notifications: new LocalNotificationRepository(store),
      academic: new LocalAcademicRepository(store),
      directMessages: new LocalDirectMessageRepository(store),
      promotions: new LocalPromotionRepository(),
      feedback: new LocalFeedbackRepository(store),
    };
  }

  const firebase = getFirebase(config.firebase);
  const useCloudinary = hasCloudinary(config);
  return {
    ...device,
    mode: 'cloud',
    photoProvider: useCloudinary ? 'cloudinary' : 'firebase',
    auth: new FirebaseAuthGateway(firebase.auth, firebase.db),
    moments: new FirestoreMomentRepository(firebase.db),
    photos: useCloudinary
      ? new CloudinaryPhotoStorage(config.cloudinary, undefined, () =>
          firebase.auth.currentUser ? firebase.auth.currentUser.getIdToken() : Promise.resolve(null),
        )
      : new FirebasePhotoStorage(firebase.storage),
    directory: new FirestoreCampusDirectory(firebase.db),
    social: new FirestoreSocialGraph(firebase.db),
    events: new FirestoreEventRepository(firebase.db),
    chat: new FirestoreChatRepository(firebase.db),
    reports: new FirestoreReportRepository(firebase.db),
    stories: new FirestoreStoryRepository(firebase.db),
  notifications: new FirestoreNotificationRepository(firebase.db),
    academic: new FirestoreAcademicRepository(firebase.db),
    directMessages: new FirestoreDirectMessageRepository(firebase.db),
    promotions: new FirestorePromotionRepository(firebase.db),
    feedback: new FirestoreFeedbackRepository(firebase.db),
  };
};

const baseServices = createServices();
let runtimeDemoServices: Services | null = null;

/**
 * Cambia dinámicamente el contenedor a un entorno efímero en memoria para visitantes Demo (QR),
 * o restaura los servicios de producción sin haber escrito nada en Firestore ni AsyncStorage.
 */
export const enterDemoRuntime = () => {
  const demo = createEphemeralDemoServices({
    compressor: baseServices.compressor,
    picker: baseServices.picker,
    reminders: baseServices.reminders,
  });
  runtimeDemoServices = demo.services;
  return demo.initialStudent;
};

export const exitDemoRuntime = () => {
  runtimeDemoServices = null;
};

export const isDemoRuntimeActive = () => runtimeDemoServices !== null;

export const services: Services = new Proxy(baseServices, {
  get(_target, prop, receiver) {
    const active = runtimeDemoServices ?? baseServices;
    const value = Reflect.get(active, prop, receiver);
    return typeof value === 'function' ? value.bind(active) : value;
  },
});
