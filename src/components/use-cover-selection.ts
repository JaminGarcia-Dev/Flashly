import { useCallback, useState } from 'react';

import { pickImageAsset } from '@/application/pick-image';
import {
  aspectFromDimensions,
  resolveCoverAspect,
  type CoverAspectPreset,
  type CoverFitMode,
} from '@/domain/media-aspect';

/** Hook compartido para portadas de eventos y promociones: conserva proporción real de cualquier hoja/foto y permite redimensionarla. */
export const useCoverSelection = () => {
  const [uri, setUri] = useState<string | null>(null);
  const [naturalAspect, setNaturalAspect] = useState<number | undefined>(undefined);
  const [aspectPreset, setAspectPreset] = useState<CoverAspectPreset>('auto');
  const [fitMode, setFitMode] = useState<CoverFitMode>('contain');

  const pickCover = useCallback(async () => {
    const asset = await pickImageAsset({ allowEditing: false }).catch(() => null);
    if (!asset?.uri) return;
    setUri(asset.uri);
    const detected = aspectFromDimensions(asset.width, asset.height);
    setNaturalAspect(detected);
    setAspectPreset('auto');
    setFitMode('contain');
  }, []);

  const resetCover = useCallback(() => {
    setUri(null);
    setNaturalAspect(undefined);
    setAspectPreset('auto');
    setFitMode('contain');
  }, []);

  const imageAspect = uri ? resolveCoverAspect(aspectPreset, naturalAspect) : undefined;
  const imageFit = uri ? fitMode : undefined;

  return {
    uri,
    naturalAspect,
    aspectPreset,
    fitMode,
    imageAspect,
    imageFit,
    setAspectPreset,
    setFitMode,
    setNaturalAspect,
    pickCover,
    resetCover,
  };
};
