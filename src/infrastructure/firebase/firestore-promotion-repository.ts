import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';

import type { ErrorListener, PromotionRepository, Unsubscribe } from '@/domain/ports';
import {
  activePromotions,
  DEFAULT_PROMOTIONS,
  formatPromotionValidity,
  type NewPromotion,
  type Promotion,
  type PromotionCategory,
} from '@/domain/promotion';

const COLLECTION = 'promotions';
const DEFAULT_IDS = new Set(DEFAULT_PROMOTIONS.map((item) => item.id));

const isCategory = (value: unknown): value is PromotionCategory =>
  value === 'comida' || value === 'papeleria' || value === 'transporte' || value === 'tecnologia' || value === 'salud';

const toMillis = (value: unknown): number | undefined => {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return undefined;
};

const toPromotion = (id: string, data: DocumentData): Promotion | null => {
  if (data.hiddenDefault === true) return null;
  const title = String(data.title ?? '').trim();
  const businessName = String(data.businessName ?? '').trim();
  if (!title || !businessName) return null;
  const isPermanent = Boolean(data.isPermanent);
  const expiresAt = isPermanent ? undefined : toMillis(data.expiresAt);
  const createdAt = toMillis(data.createdAt);
  return {
    id,
    businessName,
    title,
    description: String(data.description ?? ''),
    discountBadge: String(data.discountBadge ?? 'DESCUENTO'),
    category: isCategory(data.category) ? data.category : 'comida',
    location: String(data.location ?? 'Campus UTSV'),
    imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
    imageAspect: typeof data.imageAspect === 'number' && data.imageAspect > 0 ? data.imageAspect : undefined,
    imageFit: data.imageFit === 'cover' || data.imageFit === 'contain' ? data.imageFit : undefined,
    isPermanent,
    expiresAt,
    validUntil: String(data.validUntil || formatPromotionValidity(expiresAt, isPermanent)),
    couponCode: String(data.couponCode ?? 'FLASH-UTSV'),
    isPlusExclusive: Boolean(data.isPlusExclusive),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    createdAt,
  };
};

/** Convenios y promociones persistentes en Firestore con soporte de eliminación también para muestras iniciales. */
export class FirestorePromotionRepository implements PromotionRepository {
  constructor(private readonly db: Firestore) {}

  observeActive(onChange: (promotions: Promotion[]) => void, onError: ErrorListener): Unsubscribe {
    return onSnapshot(
      collection(this.db, COLLECTION),
      (snap) => {
        const hiddenDefaults = new Set<string>();
        const cloudPromos: Promotion[] = [];
        for (const d of snap.docs) {
          const data = d.data();
          if (data.hiddenDefault === true) {
            hiddenDefaults.add(d.id);
            continue;
          }
          const promo = toPromotion(d.id, data);
          if (promo) cloudPromos.push(promo);
        }
        const cloudIds = new Set(cloudPromos.map((item) => item.id));
        const remainingDefaults = DEFAULT_PROMOTIONS.filter((item) => !cloudIds.has(item.id) && !hiddenDefaults.has(item.id));
        onChange(activePromotions([...cloudPromos, ...remainingDefaults], Date.now()));
      },
      onError,
    );
  }

  async create(promotion: NewPromotion): Promise<void> {
    await addDoc(collection(this.db, COLLECTION), {
      businessName: promotion.businessName,
      title: promotion.title,
      description: promotion.description,
      discountBadge: promotion.discountBadge,
      category: promotion.category,
      location: promotion.location,
      imageUrl: promotion.imageUrl ?? null,
      imageAspect: promotion.imageAspect ?? null,
      imageFit: promotion.imageFit ?? null,
      couponCode: promotion.couponCode,
      isPlusExclusive: Boolean(promotion.isPlusExclusive),
      isPermanent: Boolean(promotion.isPermanent),
      validUntil: promotion.validUntil,
      expiresAt: promotion.expiresAt ? Timestamp.fromMillis(promotion.expiresAt) : null,
      createdBy: promotion.createdBy ?? '',
      createdAt: serverTimestamp(),
    });
  }

  async remove(promotionId: string, removedBy?: string): Promise<void> {
    if (DEFAULT_IDS.has(promotionId)) {
      await setDoc(doc(this.db, COLLECTION, promotionId), {
        hiddenDefault: true,
        createdBy: removedBy ?? '',
        createdAt: serverTimestamp(),
      });
      return;
    }
    await deleteDoc(doc(this.db, COLLECTION, promotionId));
  }
}
