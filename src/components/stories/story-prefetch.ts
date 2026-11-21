import { Image } from 'expo-image';

import { parseTextStoryBg } from '@/domain/personalization';
import type { UserStories } from '@/domain/story';

const isRemoteMediaUri = (uri?: string): uri is string =>
  Boolean(uri && uri.startsWith('https://') && !parseTextStoryBg(uri));

/**
 * Recopila las URLs remotas de historias adyacentes (siguientes del autor actual,
 * siguientes autores y anterior inmediata) para precargarlas antes de que el usuario toque avanzar.
 */
export const getUpcomingStoryMediaUris = (
  userStoriesList: UserStories[],
  authorIndex: number,
  storyIndex: number,
  maxCount = 8,
): string[] => {
  const urls: string[] = [];
  const seen = new Set<string>();
  const add = (uri?: string) => {
    if (!isRemoteMediaUri(uri) || seen.has(uri) || urls.length >= maxCount) return;
    seen.add(uri);
    urls.push(uri);
  };

  const currentAuthor = userStoriesList[authorIndex];
  if (currentAuthor) {
    for (let i = storyIndex + 1; i < currentAuthor.stories.length; i += 1) {
      add(currentAuthor.stories[i]?.mediaUri);
    }
  }

  for (let a = authorIndex + 1; a < Math.min(userStoriesList.length, authorIndex + 4); a += 1) {
    const author = userStoriesList[a];
    if (!author) continue;
    add(author.authorAvatar);
    for (const story of author.stories.slice(0, 2)) {
      add(story.mediaUri);
    }
  }

  if (currentAuthor && storyIndex > 0) {
    add(currentAuthor.stories[storyIndex - 1]?.mediaUri);
  } else if (authorIndex > 0) {
    const prevAuthor = userStoriesList[authorIndex - 1];
    const lastStory = prevAuthor?.stories[prevAuthor.stories.length - 1];
    add(lastStory?.mediaUri);
  }

  return urls;
};

const prefetchedUrls = new Set<string>();

/** Precarga en caché de memoria/disco las URLs no cacheadas previamente sin duplicar descargas. */
export const prefetchRemoteImages = (urls: string[]): void => {
  const pending = urls.filter((url) => isRemoteMediaUri(url) && !prefetchedUrls.has(url));
  if (pending.length === 0) return;
  for (const url of pending) prefetchedUrls.add(url);
  void Image.prefetch(pending, 'memory-disk').catch(() => {
    for (const url of pending) prefetchedUrls.delete(url);
  });
};
