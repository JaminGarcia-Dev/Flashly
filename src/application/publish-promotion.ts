import type { NotificationRepository, PhotoCompressor, PhotoStorage, PromotionRepository } from '@/domain/ports';
import { buildPromotion, type PromotionDraft } from '@/domain/promotion';

import type { PublishStep } from './publish-moment';

export const PROMO_COVER_WIDTH = 1280;

export type PublishPromotionDeps = {
  compressor: PhotoCompressor;
  photos: PhotoStorage;
  promotions: PromotionRepository;
  notifications?: NotificationRepository;
  now?: () => number;
};

export type PublishPromotionInput = {
  draft: PromotionDraft;
  coverUri?: string | null;
  imageAspect?: number;
  imageFit?: 'cover' | 'contain';
  createdBy: string;
  createdByName?: string;
};

/** Valida convenio/promoción, sube portada opcional a la nube y guarda en el repositorio. */
export const createPublishPromotion = ({
  compressor,
  photos,
  promotions,
  notifications,
  now = Date.now,
}: PublishPromotionDeps) =>
  async (input: PublishPromotionInput, onProgress?: (step: PublishStep) => void): Promise<void> => {
    const promotion = buildPromotion(
      {
        ...input.draft,
        ...(input.imageAspect ? { imageAspect: input.imageAspect } : {}),
        ...(input.imageFit ? { imageFit: input.imageFit } : {}),
      },
      input.createdBy,
      now(),
    );

    let imageUrl: string | undefined;
    if (input.coverUri) {
      onProgress?.('compress');
      const cover = await compressor.compress(input.coverUri, PROMO_COVER_WIDTH);
      onProgress?.('upload');
      imageUrl = await photos.upload(cover, { folder: 'flashly/promotions', name: `promo-${now()}` });
    }

    onProgress?.('save');
    await promotions.create({ ...promotion, imageUrl });

    if (notifications) {
      await notifications
        .create({
          kind: 'announcement',
          actorId: input.createdBy,
          actorName: input.createdByName ?? 'Campus UTSV',
          title: `Nuevo convenio: ${promotion.businessName}`,
          body: `${promotion.discountBadge} · ${promotion.title}`,
          targetRoute: '/promotions',
        })
        .catch(() => undefined);
    }
  };
