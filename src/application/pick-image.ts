import type { PickedImageAsset } from '@/domain/ports';
import { services } from '@/infrastructure/container';

/** Abre la galería del teléfono con recorte. Devuelve la ruta local o null si se cancela. */
export const pickImage = (options: { aspect: [number, number]; circular?: boolean }) => services.picker.pickImage(options);

/** Abre la galería conservando tipo MIME/archivo original (ej. GIF animados sin comprimir ni recortar). */
export const pickImageAsset = async (options: {
  aspect?: [number, number];
  circular?: boolean;
  allowEditing?: boolean;
}): Promise<PickedImageAsset | null> => {
  if (services.picker.pickImageAsset) {
    return services.picker.pickImageAsset(options);
  }
  const uri = await services.picker.pickImage({
    aspect: options.aspect ?? [1, 1],
    circular: options.circular,
  });
  return uri ? { uri } : null;
};
