import { collection, limit, onSnapshot, query, type Firestore } from 'firebase/firestore';

import type { Classmate } from '@/domain/classmate';
import type { CampusDirectory, ErrorListener, Unsubscribe } from '@/domain/ports';
import { normalizeSemester } from '@/domain/student';

const readSocialLinks = (raw: unknown): Classmate['socialLinks'] => {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const instagram = typeof obj.instagram === 'string' && obj.instagram ? obj.instagram : undefined;
  const tiktok = typeof obj.tiktok === 'string' && obj.tiktok ? obj.tiktok : undefined;
  const x = typeof obj.x === 'string' && obj.x ? obj.x : undefined;
  return instagram || tiktok || x ? { instagram, tiktok, x } : undefined;
};

/** Personas registradas en Flashly (colección "users"), en tiempo real. */
export class FirestoreCampusDirectory implements CampusDirectory {
  constructor(private readonly db: Firestore) {}

  observe(onChange: (people: Classmate[]) => void, onError: ErrorListener): Unsubscribe {
    return onSnapshot(
      query(collection(this.db, 'users'), limit(500)),
      (snap) =>
        onChange(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name ?? ''),
              group: String(data.group ?? ''),
              bio: data.bio ? String(data.bio) : undefined,
              photoUrl: typeof data.photoUrl === 'string' && data.photoUrl ? data.photoUrl : undefined,
              avatarFrame: typeof data.avatarFrame === 'string' ? (data.avatarFrame as Classmate['avatarFrame']) : undefined,
              bannerTheme: typeof data.bannerTheme === 'string' ? (data.bannerTheme as Classmate['bannerTheme']) : undefined,
              moodStatus: typeof data.moodStatus === 'string' && data.moodStatus ? data.moodStatus : undefined,
              career: typeof data.career === 'string' ? (data.career as Classmate['career']) : undefined,
              semester: typeof data.semester === 'string' && data.semester ? (normalizeSemester(data.semester) ?? data.semester) : undefined,
              pronouns: typeof data.pronouns === 'string' && data.pronouns ? data.pronouns : undefined,
              featuredBadge: typeof data.featuredBadge === 'string' && data.featuredBadge ? data.featuredBadge : undefined,
              favoriteReaction: typeof data.favoriteReaction === 'string' && data.favoriteReaction ? data.favoriteReaction : undefined,
              profileNote: typeof data.profileNote === 'string' && data.profileNote ? data.profileNote : undefined,
              profileNoteUpdatedAt: typeof data.profileNoteUpdatedAt === 'number' ? data.profileNoteUpdatedAt : undefined,
              profileSong: typeof data.profileSong === 'string' && data.profileSong ? data.profileSong : undefined,
              socialLinks: readSocialLinks(data.socialLinks),
              pinnedMoments: Array.isArray(data.pinnedMoments) ? data.pinnedMoments.filter((x): x is string => typeof x === 'string') : undefined,
              interests: Array.isArray(data.interests) ? data.interests.filter((x): x is string => typeof x === 'string') : undefined,
              cardStyle: typeof data.cardStyle === 'string' ? (data.cardStyle as Classmate['cardStyle']) : undefined,
              showStreakBuddy: typeof data.showStreakBuddy === 'boolean' ? data.showStreakBuddy : undefined,
              isAdmin: data.isAdmin === true,
              isProLegend: data.membershipTier === 'pro_legend' || data.isAdmin === true,
              followingCount: Array.isArray(data.following) ? data.following.length : undefined,
              publishedDays: Array.isArray(data.publishedDays) ? data.publishedDays.filter((x): x is string => typeof x === 'string') : undefined,
            };
          }),
        ),
      onError,
    );
  }
}
