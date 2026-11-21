import { useDirectory } from '@/application/directory-store';
import { useSession } from '@/application/session-store';

/**
 * Resuelve la foto de perfil en tiempo real desde la sesión o el directorio,
 * evitando mostrar fotos antiguas almacenadas en comentarios, historias o momentos.
 */
export const useResolvedAvatar = (authorId?: string, fallbackUri?: string): string | undefined => {
  const myUid = useSession((s) => s.student?.uid);
  const myPhoto = useSession((s) => s.student?.photoUrl);
  const peerPhoto = useDirectory((s) => (authorId ? s.people.find((p) => p.id === authorId)?.photoUrl : undefined));
  if (authorId && myUid && authorId === myUid && myPhoto) return myPhoto;
  return peerPhoto ?? fallbackUri;
};
