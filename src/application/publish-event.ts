import { buildEvent, type EventDraft } from '@/domain/event';
import type { EventRepository, NotificationRepository, PhotoCompressor, PhotoStorage } from '@/domain/ports';

import type { PublishStep } from './publish-moment';

export const COVER_WIDTH = 1280;

export type PublishEventDeps = {
  compressor: PhotoCompressor;
  photos: PhotoStorage;
  events: EventRepository;
  notifications?: NotificationRepository;
  now?: () => number;
};

export type PublishEventInput = {
  draft: EventDraft;
  coverUri?: string | null;
  imageAspect?: number;
  imageFit?: 'cover' | 'contain';
  createdBy: string;
  createdByName?: string;
};

/**
 * Caso de uso "Publicar evento": valida primero (para no subir una portada en vano),
 * luego comprime y sube la portada real a la nube y guarda el evento.
 */
export const createPublishEvent = ({ compressor, photos, events, notifications, now = Date.now }: PublishEventDeps) =>
  async (input: PublishEventInput, onProgress?: (step: PublishStep) => void): Promise<void> => {
    const event = buildEvent(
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
      const cover = await compressor.compress(input.coverUri, COVER_WIDTH);
      onProgress?.('upload');
      imageUrl = await photos.upload(cover, { folder: 'flashly/events', name: `event-${now()}` });
    }

    onProgress?.('save');
    const createdEventId = await events.create({ ...event, imageUrl });

    if (notifications) {
      await notifications
        .create({
          kind: 'announcement',
          ...(event.targetCareer ? { career: event.targetCareer } : {}),
          actorId: input.createdBy,
          actorName: input.createdByName ?? 'Campus UTSV',
          title: `Anuncio escolar: ${event.title}`,
          body: event.description || (event.location ? `Lugar: ${event.location}` : 'Nuevo anuncio o evento en el campus.'),
          ...(typeof createdEventId === 'string' && createdEventId ? { targetId: createdEventId } : {}),
          targetRoute: typeof createdEventId === 'string' && createdEventId ? `/event/${createdEventId}` : '/(tabs)/discover',
          expiresAt: event.endsAt,
        })
        .catch(() => undefined);
    }
  };
