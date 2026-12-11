import type { DirectConversation, DirectMessage } from '@/domain/direct-message';
import type { Moment, MomentComment } from '@/domain/moment';
import type { Student } from '@/domain/student';
import { LocalAuthGateway } from '@/infrastructure/local/local-auth-gateway';
import { LocalChatRepository } from '@/infrastructure/local/local-chat-repository';
import { LocalDirectMessageRepository } from '@/infrastructure/local/local-direct-message-repository';
import { LocalEventRepository } from '@/infrastructure/local/local-event-repository';
import { LocalMomentRepository } from '@/infrastructure/local/local-moment-repository';
import { LocalNotificationRepository } from '@/infrastructure/local/local-notification-repository';
import { LocalReportRepository } from '@/infrastructure/local/local-report-repository';
import { LocalSocialGraph } from '@/infrastructure/local/local-social-graph';

import { InMemoryStore } from '../../test-support/in-memory-store';

const seed = (start: number): Moment[] => [
  { id: 'demo-1', authorId: 'd1', authorName: 'Demo', back: 1, front: 2, caption: '', createdAt: start, late: false, likes: [] },
];

const newMoment = {
  id: '2026-10-13_u1', day: '2026-10-13', authorId: 'u1', authorName: 'Ana', authorGroup: '10-A',
  backUrl: 'file://b.jpg', frontUrl: 'file://f.jpg', caption: 'hola', late: false,
};

describe('modo demostración: repositorio local de momentos', () => {
  it('recuerda que ya publicaste y muestra tu momento primero', async () => {
    const repo = new LocalMomentRepository(new InMemoryStore(), seed);
    expect(await repo.hasPublished('2026-10-13', 'u1')).toBe(false);
    await repo.save(newMoment);
    expect(await repo.hasPublished('2026-10-13', 'u1')).toBe(true);

    const moments = await new Promise<Moment[]>((resolve, reject) => repo.observeDay('2026-10-13', 0, resolve, reject));
    expect(moments.map((m) => m.id)).toEqual(['2026-10-13_u1', 'demo-1']);
  });

  it('guarda las reacciones', async () => {
    const repo = new LocalMomentRepository(new InMemoryStore(), seed);
    await repo.toggleLike(seed(0)[0], 'u1');
    const moments = await new Promise<Moment[]>((resolve, reject) => repo.observeDay('2026-10-13', 0, resolve, reject));
    expect(moments[0].likes).toEqual(['u1']);
  });

  it('agrega y elimina comentarios en momentos', async () => {
    const repo = new LocalMomentRepository(new InMemoryStore(), seed);
    await repo.addComment('demo-1', { authorId: 'u1', authorName: 'Ana', text: 'Buen momento' });
    const added = await new Promise<MomentComment[]>((resolve, reject) => repo.observeComments('demo-1', resolve, reject));
    expect(added.map((c) => c.text)).toEqual(['Buen momento']);

    await repo.deleteComment('demo-1', added[0].id);
    const afterDelete = await new Promise<MomentComment[]>((resolve, reject) => repo.observeComments('demo-1', resolve, reject));
    expect(afterDelete).toEqual([]);
  });
});

describe('modo demostración: autenticación local', () => {
  const credentials = { email: 'ana@alumnos.utsv.edu.mx', password: '12345678' };

  it('registra, cierra sesión y vuelve a entrar', async () => {
    const auth = new LocalAuthGateway(new InMemoryStore());
    const seen: (Student | null)[] = [];
    auth.observe((s) => seen.push(s));

    const student = await auth.signUp({ ...credentials, name: 'Ana Ruiz', group: '10-A', career: 'ti-software' });
    expect(student).toMatchObject({ email: credentials.email, career: 'ti-software', verified: true });
    await auth.signOut();
    await auth.signIn(credentials);
    expect(seen.at(-1)?.name).toBe('Ana Ruiz');
    expect(seen.at(-1)?.career).toBe('ti-software');
  });

  it('rechaza un correo que no tiene cuenta en el teléfono', async () => {
    const auth = new LocalAuthGateway(new InMemoryStore());
    await expect(auth.signIn(credentials)).rejects.toThrow('No encontramos una cuenta');
  });
});

describe('modo demostración: tiempo real', () => {
  it('avisa al instante cuando publicas tu momento', async () => {
    const repo = new LocalMomentRepository(new InMemoryStore(), seed);
    const seen: (Moment | null)[] = [];
    const stop = repo.observeOwn('2026-10-13', 'u1', (own) => seen.push(own), () => undefined);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await repo.save(newMoment);
    await new Promise((resolve) => setTimeout(resolve, 0));
    stop();
    expect(seen[0]).toBeNull();
    expect(seen.at(-1)?.id).toBe('2026-10-13_u1');
  });

  it('entrega los mensajes nuevos del chat a quien está suscrito', async () => {
    const chat = new LocalChatRepository();
    const counts: number[] = [];
    const stop = chat.subscribe((messages) => counts.push(messages.length), () => undefined);
    await chat.send({ authorId: 'u1', authorName: 'Ana', text: '  hola   campus ' });
    stop();
    expect(counts.at(-1)).toBe(counts[0] + 1);
  });

  it('sincroniza a quién sigues y bloqueos persistentes (S2)', async () => {
    const graph = new LocalSocialGraph(new InMemoryStore());
    const seen: string[][] = [];
    const seenBlocked: string[][] = [];
    const stop = graph.observeFollowing('u1', (ids) => seen.push(ids));
    const stopBlocked = graph.observeBlocked('u1', (ids) => seenBlocked.push(ids));
    await graph.setFollowing('u1', 'u2', true);
    await graph.setBlocked('u1', 'u3', true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen.at(-1)).toEqual(['u2']);
    expect(seenBlocked.at(-1)).toEqual(['u3']);

    await graph.setBlocked('u1', 'u3', false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    stop();
    stopBlocked();
    expect(seenBlocked.at(-1)).toEqual([]);
  });

  it('muestra eventos de ejemplo y quita los que se borran', async () => {
    const events = new LocalEventRepository();
    let ids: string[] = [];
    const stop = events.observeUpcoming((list) => (ids = list.map((e) => e.id)), () => undefined);
    expect(ids.length).toBeGreaterThan(0);
    await events.remove(ids[0]);
    stop();
    expect(ids).not.toContain('demo-1');
  });

  it('mantiene idempotencia en reintentos de DM y sincroniza el resumen al editar o borrar (A1)', async () => {
    const repo = new LocalDirectMessageRepository(new InMemoryStore());
    const msg: DirectMessage = {
      id: 'm-1',
      senderId: 'u1',
      receiverId: 'u2',
      text: 'Hola inicial',
      mediaType: 'text',
      createdAt: 1000,
      status: 'sent',
    };
    const peer = { uid: 'u2', name: 'Carlos', group: '10-A' };

    await repo.sendMessage('u1_u2', msg, peer);
    await repo.sendMessage('u1_u2', msg, peer);

    const msgs = await new Promise<DirectMessage[]>((resolve, reject) => repo.observeMessages('u1_u2', resolve, reject));
    expect(msgs).toHaveLength(1);

    await repo.editMessage('u1_u2', 'm-1', 'Hola editado');
    const convsAfterEdit = await new Promise<DirectConversation[]>((resolve, reject) =>
      repo.observeConversations('u1', resolve, reject),
    );
    expect(convsAfterEdit[0]?.lastMessage?.text).toBe('Hola editado');

    await repo.deleteMessage('u1_u2', 'm-1');
    const convsAfterDelete = await new Promise<DirectConversation[]>((resolve, reject) =>
      repo.observeConversations('u1', resolve, reject),
    );
    expect(convsAfterDelete[0]?.lastMessage).toBeUndefined();
  });

  it('no salta mensajes con la misma marca de tiempo al paginar historial de DMs (R2)', async () => {
    const repo = new LocalDirectMessageRepository(new InMemoryStore());
    const peer = { uid: 'u2', name: 'Carlos', group: '10-A' };
    await repo.sendMessage('u1_u2', { id: 'm-1', senderId: 'u1', receiverId: 'u2', text: 'A', mediaType: 'text', createdAt: 2000, status: 'sent' }, peer);
    await repo.sendMessage('u1_u2', { id: 'm-2', senderId: 'u1', receiverId: 'u2', text: 'B', mediaType: 'text', createdAt: 2000, status: 'sent' }, peer);
    await repo.sendMessage('u1_u2', { id: 'm-3', senderId: 'u1', receiverId: 'u2', text: 'C', mediaType: 'text', createdAt: 2000, status: 'sent' }, peer);

    const older = await repo.loadOlderMessages('u1_u2', 2000, 10, 'm-3');
    expect(older.map((m) => m.id)).toEqual(['m-1', 'm-2']);
  });

  it('observa, resuelve y limpia reportes y comunicados locales en modo administración', async () => {
    const reports = new LocalReportRepository();
    let latestId = '';
    let listLength = 0;
    let firstStatus = '';
    const stop = reports.observeReports((items) => {
      listLength = items.length;
      latestId = items[0]?.id ?? '';
      firstStatus = items[0]?.status ?? '';
    }, () => undefined);

    await reports.report({ kind: 'story', targetId: 'st-1', authorId: 'u2', reportedBy: 'u1' });
    expect(listLength).toBe(1);
    expect(firstStatus).toBe('pending');
    expect(latestId).toBeTruthy();

    await reports.resolveReport(latestId, 'dismissed', 'admin-1');
    expect(firstStatus).toBe('dismissed');

    await reports.deleteReport(latestId);
    expect(listLength).toBe(0);
    stop();

    const notifs = new LocalNotificationRepository(new InMemoryStore());
    await notifs.create({
      kind: 'announcement',
      actorId: 'admin-1',
      actorName: 'Admin',
      title: 'Aviso test',
      body: 'Prueba',
    });
    const before = await new Promise<string[]>((resolve) =>
      notifs.observeForUser('u2', 'ti-software', (items) => resolve(items.map((x) => x.id)), () => undefined),
    );
    expect(before).toHaveLength(1);
    await notifs.remove(before[0]);
    const after = await new Promise<string[]>((resolve) =>
      notifs.observeForUser('u2', 'ti-software', (items) => resolve(items.map((x) => x.id)), () => undefined),
    );
    expect(after).toEqual([]);
  });
});
