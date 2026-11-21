import type { ErrorListener, PromotionRepository, Unsubscribe } from '@/domain/ports';
import { activePromotions, DEFAULT_PROMOTIONS, type NewPromotion, type Promotion } from '@/domain/promotion';

import { LocalChangeNotifier } from './local-change-notifier';

/** Convenios y promociones en memoria para el modo demostración o pruebas locales. */
export class LocalPromotionRepository implements PromotionRepository {
  private items: Promotion[] = [...DEFAULT_PROMOTIONS];
  private readonly changes = new LocalChangeNotifier();

  observeActive(onChange: (promotions: Promotion[]) => void, _onError: ErrorListener): Unsubscribe {
    const emit = () => onChange(activePromotions(this.items, Date.now()));
    emit();
    return this.changes.subscribe(emit);
  }

  async create(promotion: NewPromotion): Promise<void> {
    this.items = [{ ...promotion, id: `promo-local-${Date.now()}` }, ...this.items];
    this.changes.notify();
  }

  async remove(promotionId: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== promotionId);
    this.changes.notify();
  }
}
