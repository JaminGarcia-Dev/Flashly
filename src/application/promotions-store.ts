import { create } from 'zustand';

import type { Promotion } from '@/domain/promotion';
import { services } from '@/infrastructure/container';

type PromotionsState = {
  items: Promotion[];
  loading: boolean;
  start: () => () => void;
  remove: (promotionId: string, removedBy?: string) => Promise<void>;
  reset: () => void;
};

/** Estado en vivo de convenios y promociones del campus. */
export const usePromotions = create<PromotionsState>((set) => ({
  items: [],
  loading: true,

  start: () => {
    set({ loading: true });
    return services.promotions.observeActive(
      (items) => set({ items, loading: false }),
      () => set({ loading: false }),
    );
  },

  remove: (promotionId, removedBy) => services.promotions.remove(promotionId, removedBy),

  reset: () => set({ items: [], loading: false }),
}));
