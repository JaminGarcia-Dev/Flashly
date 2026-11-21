export type CoverAspectPreset = 'auto' | '16:9' | '4:3' | '1:1' | '4:5' | '3:4';
export type CoverFitMode = 'contain' | 'cover';

export const COVER_ASPECT_OPTIONS: {
  id: CoverAspectPreset;
  label: string;
  ratio?: number;
}[] = [
  { id: 'auto', label: 'Original' },
  { id: '16:9', label: '16:9' , ratio: 16 / 9 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5 Flyer', ratio: 4 / 5 },
  { id: '3:4', label: '3:4 Carta', ratio: 3 / 4 },
];

export const MIN_COVER_ASPECT = 0.55;
export const MAX_COVER_ASPECT = 2.2;
export const DEFAULT_COVER_ASPECT = 16 / 9;

/** Mantiene cualquier relación de aspecto dentro de márgenes legibles para tarjetas móviles y Web. */
export const clampCoverAspect = (ratio?: number): number => {
  if (!ratio || !Number.isFinite(ratio) || ratio <= 0) return DEFAULT_COVER_ASPECT;
  return Math.min(MAX_COVER_ASPECT, Math.max(MIN_COVER_ASPECT, Number(ratio.toFixed(3))));
};

/** Calcula la relación ancho/alto a partir de las dimensiones reales de la foto subida. */
export const aspectFromDimensions = (width?: number, height?: number): number | undefined => {
  if (!width || !height || width <= 0 || height <= 0) return undefined;
  return clampCoverAspect(width / height);
};

/** Resuelve la proporción efectiva según el preajuste elegido o la proporción original de la foto. */
export const resolveCoverAspect = (preset: CoverAspectPreset, naturalRatio?: number): number => {
  if (preset === 'auto') return clampCoverAspect(naturalRatio);
  const found = COVER_ASPECT_OPTIONS.find((opt) => opt.id === preset);
  return clampCoverAspect(found?.ratio);
};
