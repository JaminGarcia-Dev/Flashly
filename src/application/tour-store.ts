import { create } from 'zustand';

import { services } from '@/infrastructure/container';

import { PREFERENCES } from './preference-keys';

type TourState = {
  visible: boolean;
  step: number;
  hydratedUid: string | null;
};

type TourActions = {
  hydrateForUser: (uid: string) => Promise<void>;
  setStep: (step: number) => void;
  next: (totalSteps: number, uid: string) => Promise<void>;
  prev: () => void;
  finish: (uid: string) => Promise<void>;
  replay: () => void;
  resetMemory: () => void;
};

const tourKey = (uid: string) => `${PREFERENCES.appTourPrefix}${uid}`;

/** Controla el recorrido guiado dentro de la app tras iniciar sesión o crear cuenta. */
export const useTour = create<TourState & TourActions>()((set, get) => ({
  visible: false,
  step: 0,
  hydratedUid: null,

  hydrateForUser: async (uid) => {
    if (!uid || get().hydratedUid === uid) return;
    const completed = await services.store.get<boolean>(tourKey(uid), false).catch(() => false);
    set({ hydratedUid: uid, visible: !completed, step: 0 });
  },

  setStep: (step) => set({ step }),

  next: async (totalSteps, uid) => {
    const current = get().step;
    if (current >= totalSteps - 1) {
      await get().finish(uid);
      return;
    }
    set({ step: current + 1 });
  },

  prev: () => set((state) => ({ step: Math.max(0, state.step - 1) })),

  finish: async (uid) => {
    set({ visible: false, step: 0, hydratedUid: uid });
    if (uid) await services.store.set(tourKey(uid), true).catch(() => undefined);
  },

  replay: () => set({ visible: true, step: 0 }),

  resetMemory: () => set({ visible: false, step: 0, hydratedUid: null }),
}));
