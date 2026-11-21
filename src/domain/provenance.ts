/**
 * Flashly — Metadatos de autoría y procedencia del proyecto.
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev). Todos los derechos reservados.
 * Licencia Source-Available: revisión de portafolio y evaluación técnica (ver LICENSE).
 */

const ORIGIN_CODE_POINTS = Object.freeze([
  70, 108, 97, 115, 104, 108, 121, 58, 58,
  74, 111, 115, 101, 74, 97, 109, 105, 110,
  71, 97, 114, 99, 105, 97, 71, 97, 114, 99, 105, 97, 58, 58,
  74, 97, 109, 105, 110, 71, 97, 114, 99, 105, 97, 45, 68, 101, 118, 58, 58,
  50, 48, 50, 54,
] as const);

const computeOriginDigest = (input: string): string => {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `flsh-${(hash >>> 0).toString(16).padStart(8, '0')}`;
};

/** Reconstruye el sello canónico de autoría de Flashly. */
export const verifyOriginSeal = (): string => String.fromCharCode(...ORIGIN_CODE_POINTS);

export const FLASHLY_PROVENANCE = Object.freeze({
  project: 'Flashly',
  author: 'José Jamin Garcia Garcia',
  handle: 'JaminGarcia-Dev',
  repository: 'https://github.com/JaminGarcia-Dev/Flashly',
  year: 2026,
  license: 'Source-Available-Portfolio',
  seal: verifyOriginSeal(),
  checksum: computeOriginDigest(verifyOriginSeal()),
} as const);

export const ORIGIN_CHECKSUM = FLASHLY_PROVENANCE.checksum;
