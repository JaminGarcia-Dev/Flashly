import type { AppNotification } from '@/domain/notification';
import type { KeyValueStore } from '@/domain/ports';
import type { Story, StoryComment } from '@/domain/story';
import { LocalNotificationRepository } from '@/infrastructure/local/local-notification-repository';
import { LocalStoryRepository } from '@/infrastructure/local/local-story-repository';

const memoryStore = (): KeyValueStore => {
  const data = new Map<string, unknown>();
  return {
    get: async <T>(key: string, fallback: T) => (data.has(key) ? (data.get(key) as T) : fallback),
    set: async <T>(key: string, value: T) => {
      data.set(key, value);
    },
    remove: async (key: string) => {
      data.delete(key);
    },
  };
};

describe('LocalStoryRepository & LocalNotificationRepository', () => {
  it('guarda vistas, reacciones y comentarios en historias y actualiza el conteo', async () => {
    const repo = new LocalStoryRepository(memoryStore());
    await repo.publish({
      authorId: 'u1',
      authorName: 'Ana',
      mediaUri: 'https://cdn.test/story.jpg',
      caption: 'Campus',
    });

    let stories: Story[] = [];
    const stop = repo.observeActive((list) => {
      stories = list;
    }, () => undefined);
    await new Promise((r) => setTimeout(r, 10));

    expect(stories).toHaveLength(1);
    const story = stories[0];

    await repo.markViewed(story.id, 'u2');
    await repo.toggleReaction(
      {
        id: story.id,
        authorId: 'u1',
        authorName: 'Ana',
        mediaUri: 'https://cdn.test/story.jpg',
        createdAt: Date.now(),
        views: ['u2'],
      },
      'u2',
      'flame',
    );
    await repo.addComment(story.id, {
      authorId: 'u2',
      authorName: 'Luis',
      text: '¡Excelente foto!',
    });

    let comments: StoryComment[] = [];
    const stopComments = repo.observeComments(story.id, (c) => {
      comments = c;
    }, () => undefined);
    await new Promise((r) => setTimeout(r, 15));

    expect(comments.map((c) => c.text)).toEqual(['¡Excelente foto!']);
    const latest = stories[0];
    expect(latest.views).toEqual(['u2']);
    expect(latest.reactions).toEqual({ u2: 'flame' });
    expect(latest.commentsCount).toBe(1);

    await repo.deleteComment(story.id, comments[0].id);
    await new Promise((r) => setTimeout(r, 15));
    expect(comments).toEqual([]);
    expect(stories[0].commentsCount).toBe(0);

    stopComments();
    stop();
  });

  it('filtra notificaciones locales por destinatario y carrera', async () => {
    const repo = new LocalNotificationRepository(memoryStore());
    await repo.create({
      kind: 'academic_post',
      career: 'ti-software',
      actorId: 'u2',
      actorName: 'Carlos',
      title: 'Ayuda con React',
      body: 'Duda de hooks',
    });
    await repo.create({
      kind: 'academic_post',
      career: 'gastronomia',
      actorId: 'u3',
      actorName: 'Sofía',
      title: 'Receta base',
      body: 'Panadería',
    });
    await repo.create({
      kind: 'story_comment',
      recipientId: 'u1',
      actorId: 'u2',
      actorName: 'Carlos',
      title: 'Carlos comentó tu historia',
      body: 'Qué buena onda',
    });

    let received: AppNotification[] = [];
    const stop = repo.observeForUser('u1', 'ti-software', (items) => {
      received = items;
    }, () => undefined);
    await new Promise((r) => setTimeout(r, 15));

    expect(received.map((n) => n.title).sort()).toEqual(['Ayuda con React', 'Carlos comentó tu historia']);
    stop();
  });
});
