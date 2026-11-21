import { launchImageLibraryAsync } from 'expo-image-picker';

import type { ImagePicker, PickedImageAsset } from '@/domain/ports';

/** Galería del teléfono (con recorte opcional; sin recorte conserva GIF animados y archivo original). */
export class ExpoImagePicker implements ImagePicker {
  async pickImageAsset({
    aspect,
    circular,
    allowEditing = true,
  }: {
    aspect?: [number, number];
    circular?: boolean;
    allowEditing?: boolean;
  } = {}): Promise<PickedImageAsset | null> {
    const result = await launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: allowEditing,
      ...(allowEditing && aspect ? { aspect, shape: circular ? ('oval' as const) : ('rectangle' as const) } : {}),
      quality: allowEditing ? 0.9 : 1,
    });
    if (result.canceled) return null;
    const asset = result.assets[0] as (typeof result.assets)[number] & { file?: Blob };
    if (!asset?.uri) return null;
    return {
      uri: asset.uri,
      mimeType: asset.mimeType ?? undefined,
      fileName: asset.fileName ?? undefined,
      webFile: asset.file,
      width: typeof asset.width === 'number' && asset.width > 0 ? asset.width : undefined,
      height: typeof asset.height === 'number' && asset.height > 0 ? asset.height : undefined,
    };
  }

  async pickImage({ aspect, circular }: { aspect: [number, number]; circular?: boolean }): Promise<string | null> {
    const asset = await this.pickImageAsset({ aspect, circular, allowEditing: true });
    return asset?.uri ?? null;
  }
}
