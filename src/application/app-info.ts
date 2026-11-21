/**
 * Metadatos en tiempo de ejecución de Flashly.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 */
import { FLASHLY_PROVENANCE, verifyOriginSeal } from '@/domain/provenance';
import { services } from '@/infrastructure/container';
import { APP_VERSION } from '@/infrastructure/env';

export const appInfo = {
  version: APP_VERSION,
  author: FLASHLY_PROVENANCE.author,
  handle: FLASHLY_PROVENANCE.handle,
  repository: FLASHLY_PROVENANCE.repository,
  originChecksum: FLASHLY_PROVENANCE.checksum,
  get originSeal() {
    return verifyOriginSeal();
  },
  get mode() {
    return services.mode;
  },
};
