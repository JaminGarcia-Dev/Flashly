import { create } from 'zustand';

import type { UtsvCareer } from '@/domain/academic-support';
import type { ProfileUpdate, Unsubscribe } from '@/domain/ports';
import { isPrivacyAccepted, PRIVACY_NOTICE_VERSION } from '@/domain/privacy';
import { emailSchema, parseOrThrow, signInSchema, signUpSchema, type Student } from '@/domain/student';
import { enterDemoRuntime, exitDemoRuntime, services } from '@/infrastructure/container';

import { useAcademic } from './academic-store';
import { useEvents } from './events-store';
import { useNotifications } from './notifications-store';
import { PREFERENCES } from './preference-keys';
import { usePromotions } from './promotions-store';
import { useStreak } from './streak-store';
import { useTour } from './tour-store';

type SessionState = {
  ready: boolean;
  onboarded: boolean;
  privacyAccepted: boolean;
  isDemo: boolean;
  student: Student | null;
  windowOverride: number | null;
};

type SessionActions = {
  start: () => Unsubscribe;
  acceptPrivacyNotice: () => Promise<void>;
  revokePrivacyNotice: () => Promise<void>;
  finishOnboarding: () => Promise<void>;
  enterDemoMode: () => Student;
  exitDemoMode: () => Promise<void>;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signUp: (input: { name: string; group: string; career?: UtsvCareer; semester?: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  resendVerification: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<string>;
  setWindowOverride: (start: number | null) => Promise<void>;
  updateProfile: (data: ProfileUpdate) => Promise<void>;
  deleteAccount: () => Promise<void>;
};

let authStop: Unsubscribe = () => undefined;

const resetTransientStores = () => {
  useTour.getState().resetMemory();
  useStreak.getState().reset();
  useEvents.setState({ events: [], loaded: false });
  usePromotions.getState().reset();
  useAcademic.setState({ posts: [], loaded: false });
  useNotifications.setState({ items: [], lastReadAt: 0 });
};

/** Estado global de la sesión con Zustand. Soporta sesión real en Firebase y Modo Demo aislado en memoria. */
export const useSession = create<SessionState & SessionActions>()((set, get) => ({
  ready: false,
  onboarded: false,
  privacyAccepted: false,
  isDemo: false,
  student: null,
  windowOverride: null,

  start: () => {
    authStop();
    let cancelled = false;
    void (async () => {
      const [onboarded, windowOverride, privacyVersion] = await Promise.all([
        services.store.get<boolean>(PREFERENCES.onboarded, false),
        services.store.get<number | null>(PREFERENCES.windowOverride, null),
        services.store.get<string | null>(PREFERENCES.privacyAcceptedVersion, null),
      ]);
      if (cancelled || get().isDemo) return;
      set({
        onboarded,
        windowOverride,
        privacyAccepted: isPrivacyAccepted(privacyVersion),
      });
      authStop = services.auth.observe((student) => {
        if (get().isDemo) return;
        set((state) => ({
          ready: true,
          student: student && state.student?.uid === student.uid && state.student.verified ? { ...student, verified: true } : student,
        }));
      });
    })();
    return () => {
      cancelled = true;
      authStop();
    };
  },

  acceptPrivacyNotice: async () => {
    await services.store.set(PREFERENCES.privacyAcceptedVersion, PRIVACY_NOTICE_VERSION);
    set({ privacyAccepted: true });
  },

  revokePrivacyNotice: async () => {
    await services.store.remove(PREFERENCES.privacyAcceptedVersion);
    set({ privacyAccepted: false });
  },

  finishOnboarding: async () => {
    await services.store.set(PREFERENCES.onboarded, true);
    set({ onboarded: true });
  },

  enterDemoMode: () => {
    authStop();
    resetTransientStores();
    const keepPrivacyAccepted = get().privacyAccepted;
    const demoStudent = enterDemoRuntime();
    set({
      ready: true,
      onboarded: true,
      privacyAccepted: keepPrivacyAccepted,
      isDemo: true,
      student: demoStudent,
      windowOverride: null,
    });
    return demoStudent;
  },

  exitDemoMode: async () => {
    exitDemoRuntime();
    resetTransientStores();
    set({ isDemo: false, student: null, ready: true });
    get().start();
  },

  signIn: async (input) => {
    if (get().isDemo) await get().exitDemoMode();
    await services.auth.signIn(parseOrThrow(signInSchema, input));
  },

  signUp: async (input) => {
    if (get().isDemo) await get().exitDemoMode();
    const student = await services.auth.signUp(parseOrThrow(signUpSchema, input));
    set({ student });
  },

  signOut: async () => {
    if (get().isDemo) {
      await get().exitDemoMode();
      return;
    }
    await services.auth.signOut();
    resetTransientStores();
    set({ student: null });
  },

  refreshVerification: async () => {
    const verified = await services.auth.refreshVerification();
    set((state) => ({ student: state.student ? { ...state.student, verified } : null }));
    return verified;
  },

  resendVerification: () => services.auth.resendVerification(),

  /** Valida el correo, envía el enlace y devuelve el correo normalizado para el mensaje. */
  sendPasswordReset: async (email) => {
    const valid = parseOrThrow(emailSchema, { email });
    await services.auth.sendPasswordReset(valid.email);
    return valid.email;
  },

  updateProfile: async (data) => {
    await services.auth.updateProfile(data);
    // Solo los campos enviados: un `group: undefined` (maestros) no debe borrar el grupo en memoria.
    const changes = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
    set((state) => ({ student: state.student ? { ...state.student, ...changes } : null }));
  },

  setWindowOverride: async (start) => {
    if (start === null) await services.store.remove(PREFERENCES.windowOverride);
    else await services.store.set(PREFERENCES.windowOverride, start);
    set({ windowOverride: start });
  },

  deleteAccount: async () => {
    if (get().isDemo) {
      await get().exitDemoMode();
      return;
    }
    if (services.auth.deleteAccount) {
      await services.auth.deleteAccount();
    } else {
      await services.auth.signOut();
    }
    resetTransientStores();
    set({ student: null });
  },
}));
