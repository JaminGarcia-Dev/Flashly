// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync: (file: string, encoding: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { resolve: (...segments: string[]) => string };

const rootDir = (process as unknown as { cwd: () => string }).cwd();
const firestoreRules = fs.readFileSync(path.resolve(rootDir, 'firebase/firestore.rules'), 'utf8');
const storageRules = fs.readFileSync(path.resolve(rootDir, 'firebase/storage.rules'), 'utf8');

describe('contrato de seguridad en firebase/firestore.rules y storage.rules', () => {
  it('protege colecciones de campus con isStudent() y aisla /private y /blocks por propietario', () => {
    expect(firestoreRules).toContain('match /private/{docId}');
    expect(firestoreRules).toContain('match /blocks/{targetUid}');
    expect(firestoreRules).toMatch(/match \/events\/\{eventId\}[\s\S]*?allow read: if isStudent\(\);/);
    expect(firestoreRules).toMatch(/match \/promotions\/\{promoId\}[\s\S]*?allow read: if isStudent\(\);/);
  });

  it('admite reportes de historias y bloquea envío bidireccional de DMs entre usuarios bloqueados', () => {
    expect(firestoreRules).toContain("request.resource.data.kind in ['moment', 'message', 'story']");
    expect(firestoreRules).toContain('getAfter(/databases/$(database)/documents/directChats/$(chatId)).data');
    expect(firestoreRules).toContain(
      '!exists(/databases/$(database)/documents/users/$(request.resource.data.receiverId)/blocks/$(request.auth.uid))',
    );
    expect(firestoreRules).toContain(
      '!exists(/databases/$(database)/documents/users/$(request.auth.uid)/blocks/$(request.resource.data.receiverId))',
    );
  });

  it('cubre paridad de rutas multimedia y privacidad DM por chatId en firebase/storage.rules (A3 / S2)', () => {
    expect(storageRules).toContain('match /flashly/{day}/{uid}/{file}');
    expect(storageRules).toContain('match /flashly/avatars/{uid}/{file}');
    expect(storageRules).toContain('match /stories/{uid}/{file}');
    expect(storageRules).toContain('match /dm/{chatId}/{uid}/{file}');
    expect(storageRules).toContain('isDirectChatParticipant(chatId)');
    expect(storageRules).toContain('dmAttachmentSizeAllowed()');
    expect(storageRules).toContain('match /dm/{uid}/{file}');
    expect(storageRules).toContain('match /campus-chat/{file}');
  });
});
