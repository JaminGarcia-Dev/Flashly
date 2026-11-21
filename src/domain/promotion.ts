import { DomainError } from './domain-error';
import type { CoverFitMode } from './media-aspect';

/**
 * Modelo de Dominio: Promociones Universitarias y Comercio Local
 * Convenios y descuentos exclusivos para la comunidad estudiantil UTSV.
 */

export type PromotionCategory = 'comida' | 'papeleria' | 'transporte' | 'tecnologia' | 'salud';

export type PromotionDurationPreset =
  | 'permanent'
  | '1d'
  | '3d'
  | '7d'
  | '15d'
  | '30d'
  | '90d'
  | '180d';

export const PROMOTION_CATEGORIES: { key: PromotionCategory; label: string }[] = [
  { key: 'comida', label: 'Comida & Snacks' },
  { key: 'papeleria', label: 'Papelería & Copias' },
  { key: 'transporte', label: 'Transporte' },
  { key: 'tecnologia', label: 'Tecnología' },
  { key: 'salud', label: 'Salud & Bienestar' },
];

export const PROMOTION_DURATIONS: { id: PromotionDurationPreset; label: string; days?: number }[] = [
  { id: 'permanent', label: 'Para siempre' },
  { id: '1d', label: '24 horas', days: 1 },
  { id: '3d', label: '3 días', days: 3 },
  { id: '7d', label: '7 días', days: 7 },
  { id: '15d', label: '15 días', days: 15 },
  { id: '30d', label: '1 mes', days: 30 },
  { id: '90d', label: '3 meses', days: 90 },
  { id: '180d', label: '6 meses', days: 180 },
];

export type Promotion = {
  id: string;
  businessName: string;
  title: string;
  description: string;
  discountBadge: string;
  category: PromotionCategory;
  location: string;
  distanceMeters?: number;
  imageUrl?: string;
  imageAspect?: number;
  imageFit?: CoverFitMode;
  validUntil: string;
  expiresAt?: number;
  isPermanent?: boolean;
  couponCode: string;
  isPlusExclusive?: boolean;
  createdBy?: string;
  createdAt?: number;
};

export type NewPromotion = Omit<Promotion, 'id'>;

export type PromotionDraft = {
  businessName: string;
  title: string;
  description: string;
  discountBadge: string;
  category: PromotionCategory;
  location: string;
  couponCode: string;
  durationPreset: PromotionDurationPreset;
  isPlusExclusive?: boolean;
  imageAspect?: number;
  imageFit?: CoverFitMode;
};

const DAY_MS = 24 * 60 * 60_000;

export const isPromotionActive = (promotion: Pick<Promotion, 'isPermanent' | 'expiresAt'>, now = Date.now()): boolean => {
  if (promotion.isPermanent || !promotion.expiresAt) return true;
  return promotion.expiresAt > now;
};

export const activePromotions = <T extends Pick<Promotion, 'isPermanent' | 'expiresAt' | 'createdAt'>>(
  promotions: T[],
  now = Date.now(),
): T[] =>
  promotions
    .filter((p) => isPromotionActive(p, now))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

export const formatPromotionValidity = (expiresAt?: number, isPermanent?: boolean): string => {
  if (isPermanent || !expiresAt) return 'Para siempre';
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).format(expiresAt);
};

/** Valida y construye un convenio o promoción listo para guardarse en Firestore / Local. */
export const buildPromotion = (draft: PromotionDraft, createdBy: string, now = Date.now()): NewPromotion => {
  const businessName = draft.businessName.trim();
  const title = draft.title.trim();
  const description = draft.description.trim();
  const discountBadge = draft.discountBadge.trim();
  const location = draft.location.trim();
  const couponCode = draft.couponCode.trim().toUpperCase();

  if (businessName.length < 2) throw new DomainError('Escribe el nombre del negocio o institución.', 'promo/business');
  if (title.length < 3) throw new DomainError('El título de la promoción debe tener al menos 3 letras.', 'promo/title');
  if (description.length < 5) throw new DomainError('Agrega una breve descripción del beneficio.', 'promo/description');
  if (!discountBadge) throw new DomainError('Indica el descuento o beneficio (ej. 20% OFF o 2x1).', 'promo/badge');
  if (!location) throw new DomainError('Indica dónde se canjea la promoción.', 'promo/location');
  if (couponCode.length < 2) throw new DomainError('Agrega un código de cupón o referencia.', 'promo/coupon');

  const preset = PROMOTION_DURATIONS.find((item) => item.id === draft.durationPreset) ?? PROMOTION_DURATIONS[0];
  const isPermanent = preset.id === 'permanent' || !preset.days;
  const expiresAt = isPermanent ? undefined : now + (preset.days ?? 0) * DAY_MS;

  return {
    businessName: businessName.slice(0, 60),
    title: title.slice(0, 80),
    description: description.slice(0, 280),
    discountBadge: discountBadge.slice(0, 24),
    category: draft.category,
    location: location.slice(0, 60),
    couponCode: couponCode.slice(0, 24),
    isPlusExclusive: Boolean(draft.isPlusExclusive),
    isPermanent,
    expiresAt,
    validUntil: formatPromotionValidity(expiresAt, isPermanent),
    ...(draft.imageAspect ? { imageAspect: draft.imageAspect } : {}),
    ...(draft.imageFit ? { imageFit: draft.imageFit } : {}),
    createdBy,
    createdAt: now,
  };
};

export const DEFAULT_PROMOTIONS: Promotion[] = [
  {
    id: 'promo-1',
    businessName: 'Cafetería Central UTSV',
    title: 'Combo Estudiantil Flash',
    description: 'Baguette + Café americano o jugo natural mostrando tu perfil de Flashly.',
    discountBadge: '20% OFF',
    category: 'comida',
    location: 'Cafetería del Campus',
    validUntil: 'Para siempre',
    isPermanent: true,
    couponCode: 'FLASH-CAFE20',
  },
  {
    id: 'promo-2',
    businessName: 'Copias y Planos El Halcón',
    title: 'Impresiones de Proyectos e Integradoras',
    description: 'Descuento especial por volumen en impresiones láser y engargolados.',
    discountBadge: '15% OFF',
    category: 'papeleria',
    location: 'Frente a Entrada Principal UTSV',
    validUntil: '30 Nov 2027',
    expiresAt: new Date(2027, 10, 30, 23, 59).getTime(),
    couponCode: 'HALCON-PRINT',
  },
  {
    id: 'promo-3',
    businessName: 'Taquería La Esquina Universitaria',
    title: 'Martes de Tacos 2x1',
    description: 'Aplica en todos los tacos al pastor y gringas con credencial o Flashly activa.',
    discountBadge: '2x1',
    category: 'comida',
    location: 'Av. Universidad #402',
    validUntil: 'Para siempre',
    isPermanent: true,
    couponCode: 'TACOS-UTSV',
  },
  {
    id: 'promo-4',
    businessName: 'Transporte Colectivo Campus',
    title: 'Bono Mensual Estudiantil',
    description: 'Tarifa preferencial para alumnos foráneos de Coatzacoalcos y Minatitlán.',
    discountBadge: '30% OFF',
    category: 'transporte',
    location: 'Parada Oficial UTSV',
    validUntil: 'Para siempre',
    isPermanent: true,
    couponCode: 'RUTA-CAMPUS',
    isPlusExclusive: true,
  },
];

/** Alias de compatibilidad con pruebas y referencias anteriores. */
export const MOCK_PROMOTIONS = DEFAULT_PROMOTIONS;
