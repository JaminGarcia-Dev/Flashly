import { countdown24h } from '@/components/time-format';
import {
  filterActiveStories,
  groupStoriesByAuthor,
  isStoryActive,
  storyTimeToExpire,
  summarizeStoryReactions,
  toggleStoryReaction,
  totalStoryReactions,
  type Story,
} from '@/domain/story';

describe('Story domain', () => {
  const now = 1000000000;
  const mockStory = (id: string, authorId: string, hoursAgo: number, views: string[] = []): Story => ({
    id,
    authorId,
    authorName: `User ${authorId}`,
    mediaUri: 'https://example.com/story.jpg',
    createdAt: now - hoursAgo * 60 * 60 * 1000,
    views,
  });

  it('determina si una historia está activa dentro de las 24 horas', () => {
    const recent = mockStory('s1', 'u1', 5);
    const expired = mockStory('s2', 'u1', 25);
    expect(isStoryActive(recent, now)).toBe(true);
    expect(isStoryActive(expired, now)).toBe(false);
  });

  it('filtra historias activas y ordena la más reciente primero', () => {
    const s1 = mockStory('s1', 'u1', 2);
    const s2 = mockStory('s2', 'u1', 10);
    const s3 = mockStory('s3', 'u1', 26); // expirada
    const result = filterActiveStories([s2, s1, s3], now);
    expect(result.length).toBe(2);
    expect(result[0].id).toBe('s1'); // 2h atrás va primero que 10h atrás
    expect(result[1].id).toBe('s2');
  });

  it('agrupa historias por autor priorizando no vistas y la más reciente primero', () => {
    const seenOld = mockStory('s1', 'u1', 5, ['me']);
    const seenNew = mockStory('s1b', 'u1-new', 1, ['me']);
    const unseenOld = mockStory('s2', 'u2', 6, []);
    const unseenNew = mockStory('s3', 'u3', 0.2, []);
    const grouped = groupStoriesByAuthor([seenOld, unseenOld, seenNew, unseenNew], 'me', now);
    expect(grouped.map((g) => g.authorId)).toEqual(['u3', 'u2', 'u1-new', 'u1']);
    expect(grouped[0].hasUnseen).toBe(true);
    expect(grouped[2].hasUnseen).toBe(false);
  });

  it('alterna reacciones de una historia y resume su conteo', () => {
    const base = mockStory('s1', 'author', 1);
    const step1 = toggleStoryReaction(base, 'u1', 'heart');
    const step2 = toggleStoryReaction(step1, 'u2', 'flame');
    const step3 = toggleStoryReaction(step2, 'u1', 'bolt');
    expect(step3.reactions).toEqual({ u1: 'bolt', u2: 'flame' });
    expect(totalStoryReactions(step3)).toBe(2);
    expect(summarizeStoryReactions(step3.reactions)).toEqual([
      { type: 'flame', count: 1 },
      { type: 'bolt', count: 1 },
    ]);

    const toggledOff = toggleStoryReaction(step3, 'u1', 'bolt');
    expect(toggledOff.reactions).toEqual({ u2: 'flame' });
    expect(totalStoryReactions(toggledOff)).toBe(1);
  });

  it('calcula y formatea la cuenta regresiva de 24 horas conforme pasa el tiempo', () => {
    const fresh = mockStory('s-fresh', 'u1', 0);
    expect(countdown24h(storyTimeToExpire(fresh, now))).toBe('24h');

    const oneMinLater = { ...fresh, createdAt: now - 60_000 };
    expect(countdown24h(storyTimeToExpire(oneMinLater, now))).toBe('23h 59m');

    const tenHoursLater = mockStory('s-10h', 'u1', 10);
    expect(countdown24h(storyTimeToExpire(tenHoursLater, now))).toBe('14h');

    const lastMinutes = { ...fresh, createdAt: now - (23 * 60 + 15) * 60_000 };
    expect(countdown24h(storyTimeToExpire(lastMinutes, now))).toBe('45m');

    const lastSeconds = { ...fresh, createdAt: now - (24 * 60 * 60_000 - 32_000) };
    expect(countdown24h(storyTimeToExpire(lastSeconds, now))).toBe('32s');

    const expired = mockStory('s-exp', 'u1', 25);
    expect(countdown24h(storyTimeToExpire(expired, now))).toBe('Expirada');
  });
});
