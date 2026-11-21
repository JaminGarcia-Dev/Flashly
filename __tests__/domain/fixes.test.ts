import { parseAudioMessage, sanitizeMessage } from '@/domain/chat-message';
import { classifyAttachmentMediaType, directChatId, isImageFileNameOrUrl } from '@/domain/direct-message';
import { REACTION_META, summarizeReactions } from '@/domain/moment';

describe('correcciones de dominio', () => {
  it('resume reacciones por tipo y mantiene significado claro', () => {
    expect(REACTION_META.heart.label).toBe('Me encanta');
    expect(REACTION_META.flame.label).toBe('Qué fuego');
    expect(REACTION_META.bolt.label).toBe('Buena vibra');
    expect(REACTION_META.cap.label).toBe('Orgullo UTSV');

    const summary = summarizeReactions({ u1: 'flame', u2: 'cap', u3: 'flame' }, ['u1', 'u2', 'u3', 'u4']);
    expect(summary).toEqual([
      { type: 'heart', count: 1 },
      { type: 'flame', count: 2 },
      { type: 'cap', count: 1 },
    ]);
  });

  it('extrae duración y URL de mensajes de audio y respeta URLs largas', () => {
    const url = 'https://res.cloudinary.com/demo/video/upload/v1234567890/campus-chat/voice-abc.m4a';
    const raw = `audio:0:14|${url}`;
    const sanitized = sanitizeMessage(raw);
    expect(sanitized).toBe(raw);
    expect(parseAudioMessage(sanitized)).toEqual({ duration: '0:14', url });
    expect(parseAudioMessage('audio:0:08')).toEqual({ duration: '0:08', url: undefined });
  });

  it('genera id determinístico para chats privados 1 a 1', () => {
    expect(directChatId('userB', 'userA')).toBe('userA_userB');
    expect(directChatId('userA', 'userB')).toBe('userA_userB');
  });

  it('clasifica imágenes y videos subidos desde archivos sin degradarlos a documento', () => {
    expect(classifyAttachmentMediaType(undefined, 'IMG_8883.png')).toBe('image');
    expect(classifyAttachmentMediaType('image/png', 'foto')).toBe('image');
    expect(classifyAttachmentMediaType('video/mp4', 'clip')).toBe('video');
    expect(classifyAttachmentMediaType('application/pdf', 'guia.pdf')).toBe('document');
    expect(isImageFileNameOrUrl('IMG_8883.png', 'https://cdn.test/raw/upload/123.bin')).toBe(true);
    expect(isImageFileNameOrUrl('tarea.pdf', 'https://cdn.test/raw/upload/tarea.pdf')).toBe(false);
  });
});
