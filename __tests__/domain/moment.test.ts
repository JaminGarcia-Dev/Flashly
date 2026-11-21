import { assertCanPublish, CAPTION_MAX, filterFeed, isLate, momentId, sanitizeCaption, toggleLike, type Moment } from '@/domain/moment';

const moment: Moment = {
  id: 'm1', authorId: 'u1', authorName: 'Ana', back: { uri: 'b' }, front: { uri: 'f' },
  caption: '', createdAt: 0, late: false, likes: ['u2'],
};

describe('reglas del momento', () => {
  it('usa un id por estudiante y por día', () => {
    expect(momentId('2026-10-13', 'u1')).toBe('2026-10-13_u1');
  });

  it('limpia espacios y limita el comentario', () => {
    expect(sanitizeCaption('  hola    mundo  ')).toBe('hola mundo');
    expect(sanitizeCaption('x'.repeat(200))).toHaveLength(CAPTION_MAX);
  });

  it('no deja publicar dos veces el mismo día', () => {
    expect(() => assertCanPublish('open', true)).toThrow('Ya publicaste');
    expect(() => assertCanPublish('waiting', true)).toThrow('Ya publicaste');
    expect(() => assertCanPublish('closed', true)).toThrow('Ya publicaste');
  });

  it('permite publicar en cualquier fase del día', () => {
    expect(() => assertCanPublish('waiting', false)).not.toThrow();
    expect(() => assertCanPublish('open', false)).not.toThrow();
    expect(() => assertCanPublish('closed', false)).not.toThrow();
    expect(isLate('open')).toBe(false);
    expect(isLate('closed')).toBe(true);
  });

  it('agrega y quita reacciones sin modificar el original', () => {
    const liked = toggleLike(moment, 'u1');
    expect(liked.likes).toEqual(['u2', 'u1']);
    expect(toggleLike(liked, 'u1').likes).toEqual(['u2']);
    expect(moment.likes).toEqual(['u2']);
  });

  it('filtra Siguiendo excluyendo la propia cuenta del usuario', () => {
    const mine: Moment = { ...moment, id: 'm-me', authorId: 'me' };
    const followed: Moment = { ...moment, id: 'm-u2', authorId: 'u2' };
    const other: Moment = { ...moment, id: 'm-u3', authorId: 'u3' };
    const feed = [mine, followed, other];

    expect(filterFeed(feed, 'following', ['me', 'u2'], 'me').map((m) => m.id)).toEqual(['m-u2']);
    expect(filterFeed(feed, 'all', ['u2'], 'me').map((m) => m.id)).toEqual(['m-me', 'm-u2', 'm-u3']);
  });
});
