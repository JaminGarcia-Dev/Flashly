import { useCallback, useState } from 'react';

import { actionSheet } from '@/application/action-sheet-store';
import { pickImageAsset } from '@/application/pick-image';
import { toast } from '@/application/toast-store';
import { useChangeAvatar } from '@/application/use-publishing';
import { useErrorText } from '@/components/localize-error';
import type { PickedImageAsset } from '@/domain/ports';

/**
 * Hook compartido para cambiar la foto de perfil o subir un GIF animado (exclusivo Pro Legend / Admin)
 * sin duplicar flujo entre ProfileCard y EditProfileScreen.
 */
export const useAvatarUpload = ({
  uid,
  previousPhotoUrl,
  allowAnimatedGif,
  successMessage = 'Foto actualizada en tu perfil',
}: {
  uid: string;
  previousPhotoUrl?: string;
  allowAnimatedGif: boolean;
  successMessage?: string;
}) => {
  const [uploading, setUploading] = useState(false);
  const changeAvatar = useChangeAvatar();
  const errorText = useErrorText();

  const runPicker = useCallback(
    async (allowEditing: boolean) => {
      const asset: PickedImageAsset | null = await pickImageAsset({
        aspect: [1, 1],
        circular: true,
        allowEditing,
      }).catch(() => null);
      if (!asset) return;

      setUploading(true);
      try {
        await changeAvatar(uid, asset, { allowAnimatedGif, previousPhotoUrl });
        toast.success(successMessage);
      } catch (error) {
        toast.error(errorText(error));
      } finally {
        setUploading(false);
      }
    },
    [allowAnimatedGif, changeAvatar, errorText, previousPhotoUrl, successMessage, uid],
  );

  const openPicker = useCallback(() => {
    if (uploading) return;
    if (!allowAnimatedGif) {
      void runPicker(true);
      return;
    }
    actionSheet.show({
      title: 'Foto de perfil',
      message: 'Como Pro Legend / Admin puedes usar una foto recortada o un GIF animado.',
      options: [
        { label: 'GIF animado (Pro Legend)', icon: 'profile', onPress: () => void runPicker(false) },
        { label: 'Foto con recorte 1:1', icon: 'profile', onPress: () => void runPicker(true) },
      ],
    });
  }, [allowAnimatedGif, runPicker, uploading]);

  return { uploading, openPicker };
};
