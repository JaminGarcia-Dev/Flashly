import { Image } from 'expo-image';

import { getUpcomingStoryMediaUris, prefetchRemoteImages } from '@/components/stories/story-prefetch';
import type { UserStories } from '@/domain/story';

jest.mock('expo-image', () => ({
  Image: {
    prefetch: jest.fn(async () => true),
  },
}));

const makeAuthor = (id: string, mediaUris: string[], avatar?: string): UserStories => ({
  authorId: id,
  authorName: `User ${id}`,
  authorAvatar: avatar,
  hasUnseen: true,
  latestCreatedAt: 1_000_000,
  stories: mediaUris.map((mediaUri, idx) => ({
    id: `${id}-s-${idx}`,
    authorId: id,
    authorName: `User ${id}`,
    mediaUri,
    createdAt: 1_000_000 + idx,
    expiresAt: 2_000_000 + idx,
    views: [],
  })),
});

describe('story-prefetch', () => {
  it('calcula URLs remotas adyacentes omitiendo estados textbg y duplicados', () => {
    const list: UserStories[] = [
      makeAuthor('a1', ['https://cdn.test/a1-0.jpg', 'textbg:#FF5722', 'https://cdn.test/a1-2.jpg']),
      makeAuthor('a2', ['https://cdn.test/a2-0.jpg', 'https://cdn.test/a2-1.jpg'], 'https://cdn.test/a2-av.jpg'),
      makeAuthor('a3', ['file://local.jpg', 'https://cdn.test/a3-1.jpg']),
    ];

    const urls = getUpcomingStoryMediaUris(list, 0, 0, 8);
    expect(urls).toEqual([
      'https://cdn.test/a1-2.jpg',
      'https://cdn.test/a2-av.jpg',
      'https://cdn.test/a2-0.jpg',
      'https://cdn.test/a2-1.jpg',
      'https://cdn.test/a3-1.jpg',
    ]);
  });

  it('solo llama Image.prefetch una vez por URL remota única', () => {
    const mockPrefetch = Image.prefetch as jest.Mock;
    mockPrefetch.mockClear();

    prefetchRemoteImages(['https://cdn.test/unique-1.jpg', 'textbg:#000000', 'https://cdn.test/unique-2.jpg']);
    prefetchRemoteImages(['https://cdn.test/unique-1.jpg', 'https://cdn.test/unique-2.jpg']);

    expect(mockPrefetch).toHaveBeenCalledTimes(1);
    expect(mockPrefetch).toHaveBeenCalledWith(
      ['https://cdn.test/unique-1.jpg', 'https://cdn.test/unique-2.jpg'],
      'memory-disk',
    );
  });
});
