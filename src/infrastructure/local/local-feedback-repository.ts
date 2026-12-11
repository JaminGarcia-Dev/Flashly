import type { FeedbackStatus, FeedbackSubmission, NewFeedbackSubmission } from '@/domain/feedback';
import type { ErrorListener, FeedbackRepository, KeyValueStore, Unsubscribe } from '@/domain/ports';

import { LocalChangeNotifier } from './local-change-notifier';

const KEY = 'flashly.local.feedback';

/** Buzón de quejas y sugerencias KISS en memoria/AsyncStorage para Modo Demo y offline. */
export class LocalFeedbackRepository implements FeedbackRepository {
  private readonly changes = new LocalChangeNotifier();

  constructor(
    private readonly store: KeyValueStore,
    seed: FeedbackSubmission[] = [],
  ) {
    if (seed.length > 0) {
      void this.store.get<FeedbackSubmission[]>(KEY, []).then((current) => {
        if (current.length === 0) {
          void this.store.set(KEY, seed).then(() => this.changes.notify());
        }
      });
    }
  }

  observeOwn(uid: string, onChange: (items: FeedbackSubmission[]) => void, onError: ErrorListener): Unsubscribe {
    return this.watch(async () => {
      const all = await this.store.get<FeedbackSubmission[]>(KEY, []);
      return all.filter((item) => item.authorId === uid).sort((a, b) => b.createdAt - a.createdAt);
    }, onChange, onError);
  }

  observeAll(onChange: (items: FeedbackSubmission[]) => void, onError: ErrorListener): Unsubscribe {
    return this.watch(async () => {
      const all = await this.store.get<FeedbackSubmission[]>(KEY, []);
      return [...all].sort((a, b) => b.createdAt - a.createdAt);
    }, onChange, onError);
  }

  async submit(item: NewFeedbackSubmission): Promise<string> {
    const all = await this.store.get<FeedbackSubmission[]>(KEY, []);
    const next: FeedbackSubmission = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: item.category,
      presetTopic: item.presetTopic?.trim() || undefined,
      message: item.message.trim(),
      authorId: item.authorId,
      authorName: item.authorName,
      authorCareer: item.authorCareer,
      authorSemester: item.authorSemester,
      status: 'pending',
      createdAt: Date.now(),
    };
    await this.store.set(KEY, [next, ...all]);
    this.changes.notify();
    return next.id;
  }

  async reply(
    feedbackId: string,
    replyText: string,
    adminName: string,
    status: FeedbackStatus = 'replied',
  ): Promise<void> {
    const all = await this.store.get<FeedbackSubmission[]>(KEY, []);
    await this.store.set(
      KEY,
      all.map((item) =>
        item.id === feedbackId
          ? {
              ...item,
              adminReply: replyText.trim(),
              repliedBy: adminName,
              repliedAt: Date.now(),
              status,
            }
          : item,
      ),
    );
    this.changes.notify();
  }

  async remove(feedbackId: string): Promise<void> {
    const all = await this.store.get<FeedbackSubmission[]>(KEY, []);
    await this.store.set(
      KEY,
      all.filter((item) => item.id !== feedbackId),
    );
    this.changes.notify();
  }

  private watch<T>(read: () => Promise<T>, onChange: (value: T) => void, onError: ErrorListener): Unsubscribe {
    let active = true;
    const emit = () => {
      read()
        .then((val) => active && onChange(val))
        .catch((err: unknown) => active && onError(err instanceof Error ? err : new Error(String(err))));
    };
    emit();
    const stop = this.changes.subscribe(emit);
    return () => {
      active = false;
      stop();
    };
  }
}
