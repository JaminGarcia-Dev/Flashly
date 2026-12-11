import {
  createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, reload, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updateProfile as setDisplayName, type Auth, type User,
} from 'firebase/auth';
import {
  deleteDoc, deleteField, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, type DocumentData, type Firestore,
} from 'firebase/firestore';

import { DomainError } from '@/domain/domain-error';
import type { NotificationPrefs } from '@/domain/notification';
import type { AuthGateway, ProfileUpdate, Unsubscribe } from '@/domain/ports';
import { normalizeSemester, type SignInInput, type SignUpInput, type Student } from '@/domain/student';

import { createResilientSubscription } from '../resilient-subscribe';

const AUTH_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'No encontramos una cuenta con ese correo.',
  'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Inicia sesión.',
  'auth/weak-password': 'La contraseña necesita al menos 8 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
};

const toDomainError = (error: unknown): DomainError => {
  const code = (error as { code?: string })?.code ?? '';
  return new DomainError(AUTH_MESSAGES[code] ?? 'No pudimos completar la operación. Intenta de nuevo.', code || 'auth');
};

const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value : undefined);

const readSocialLinks = (raw: unknown): Student['socialLinks'] => {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const instagram = text(obj.instagram);
  const tiktok = text(obj.tiktok);
  const x = text(obj.x);
  return instagram || tiktok || x ? { instagram, tiktok, x } : undefined;
};

const toStudent = (user: User, data?: DocumentData): Student => ({
  uid: user.uid,
  email: user.email ?? '',
  name: text(data?.name) ?? user.displayName ?? '',
  group: text(data?.group) ?? '',
  bio: text(data?.bio),
  photoUrl: text(data?.photoUrl),
  isAdmin: data?.isAdmin === true,
  verified: user.emailVerified,
  avatarFrame: text(data?.avatarFrame) as Student['avatarFrame'],
  bannerTheme: text(data?.bannerTheme) as Student['bannerTheme'],
  moodStatus: text(data?.moodStatus),
  career: text(data?.career) as Student['career'],
  semester: normalizeSemester(text(data?.semester)) ?? text(data?.semester),
  pronouns: text(data?.pronouns),
  featuredBadge: text(data?.featuredBadge),
  favoriteReaction: text(data?.favoriteReaction),
  profileNote: text(data?.profileNote),
  profileNoteUpdatedAt: typeof data?.profileNoteUpdatedAt === 'number' ? data.profileNoteUpdatedAt : undefined,
  profileSong: text(data?.profileSong),
  socialLinks: readSocialLinks(data?.socialLinks),
  pinnedMoments: Array.isArray(data?.pinnedMoments) ? data.pinnedMoments.filter((x): x is string => typeof x === 'string') : undefined,
  interests: Array.isArray(data?.interests) ? data.interests.filter((x): x is string => typeof x === 'string') : undefined,
  cardStyle: text(data?.cardStyle) as Student['cardStyle'],
  showStreakBuddy: typeof data?.showStreakBuddy === 'boolean' ? data.showStreakBuddy : undefined,
  publishedDays: Array.isArray(data?.publishedDays) ? data.publishedDays.filter((x): x is string => typeof x === 'string') : undefined,
  expoPushToken: text(data?.expoPushToken),
});

/** Adaptador de autenticación con Firebase Authentication + perfil en Firestore (en vivo). */
export class FirebaseAuthGateway implements AuthGateway {
  /** Evita que el perfil se cree dos veces mientras signUp lo está creando. */
  private signingUp = false;

  constructor(private readonly auth: Auth, private readonly db: Firestore) {}

  observe(listener: (student: Student | null) => void): Unsubscribe {
    let stopProfile: Unsubscribe = () => undefined;
    let lastProfile: Student | null = null;
    const stopAuth = onAuthStateChanged(this.auth, (user) => {
      stopProfile();
      stopProfile = () => undefined;
      if (!user) {
        lastProfile = null;
        listener(null);
        return;
      }
      const baseStudent = toStudent(user);
      listener(
        lastProfile && lastProfile.uid === user.uid
          ? { ...lastProfile, email: baseStudent.email, verified: baseStudent.verified }
          : baseStudent,
      );
      // El perfil se escucha en vivo con reconexión automática ante suspensiones en iOS PWA.
      stopProfile = createResilientSubscription(({ onHealthy, onError }) =>
        onSnapshot(
          doc(this.db, 'users', user.uid),
          (snap) => {
            onHealthy();
            if (snap.exists()) {
              lastProfile = toStudent(user, snap.data());
              listener(lastProfile);
            } else if (!this.signingUp && !snap.metadata.fromCache) {
              this.createProfile(user, user.displayName ?? '', '', undefined, false).catch(() => undefined);
            }
          },
          () => onError(),
        ),
      );
    });
    return () => {
      stopProfile();
      stopAuth();
    };
  }

  async signIn({ email, password }: SignInInput): Promise<void> {
    try {
      await signInWithEmailAndPassword(this.auth, email, password);
    } catch (error) {
      throw toDomainError(error);
    }
  }

  async signUp({ name, group, career, semester, email, password }: SignUpInput): Promise<Student> {
    this.signingUp = true;
    try {
      const normalizedSemester = normalizeSemester(semester) ?? (semester?.trim() || undefined);
      const { user } = await createUserWithEmailAndPassword(this.auth, email, password);
      await setDisplayName(user, { displayName: name });
      await this.createProfile(user, name, group, career, true, normalizedSemester);
      await sendEmailVerification(user);
      return {
        uid: user.uid,
        email,
        name,
        group,
        ...(career ? { career } : {}),
        ...(normalizedSemester ? { semester: normalizedSemester } : {}),
        verified: false,
      };
    } catch (error) {
      throw toDomainError(error);
    } finally {
      this.signingUp = false;
    }
  }

  async updateProfile(data: ProfileUpdate): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new DomainError('No hay sesión activa.', 'auth');
    const changes = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
    if (Object.keys(changes).length === 0) return;

    const { expoPushToken, ...publicChanges } = changes;
    if (expoPushToken !== undefined) {
      await setDoc(
        doc(this.db, 'users', user.uid, 'private', 'config'),
        { expoPushToken, updatedAt: serverTimestamp() },
        { merge: true },
      ).catch(() => undefined);
    }

    const publicPayload: Record<string, unknown> = { ...publicChanges };
    // Nunca exponer tokens push en el documento público del directorio.
    if (expoPushToken !== undefined) publicPayload.expoPushToken = deleteField();
    if (Object.keys(publicPayload).length === 0) return;

    try {
      if (data.name) await setDisplayName(user, { displayName: data.name });
      await updateDoc(doc(this.db, 'users', user.uid), publicPayload);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      // Si las reglas desplegadas aún no aceptan socialLinks, publishedDays o >60 chars en profileSong, reintenta con campos compatibles.
      if (code === 'permission-denied' || code === 'firestore/permission-denied') {
        const { socialLinks: _omitted, publishedDays: _omittedDays, ...rest } = publicPayload;
        if (typeof rest.profileSong === 'string' && rest.profileSong.length > 60) {
          rest.profileSong = rest.profileSong.slice(0, 60);
        }
        if (Object.keys(rest).length > 0) {
          try {
            await updateDoc(doc(this.db, 'users', user.uid), rest);
            return;
          } catch (retryError) {
            throw toDomainError(retryError);
          }
        }
      }
      throw toDomainError(error);
    }
  }

  async saveNotificationPrefs(prefs: NotificationPrefs): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) return;
    await setDoc(
      doc(this.db, 'users', user.uid, 'private', 'config'),
      {
        notificationPrefs: {
          dms: prefs.dms !== false,
          campusChat: prefs.campusChat !== false,
          community: prefs.community !== false,
          hidePreview: prefs.hidePreview === true,
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    ).catch(() => undefined);
  }

  async signOut(): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    if (uid) {
      await Promise.all([
        updateDoc(doc(this.db, 'users', uid, 'private', 'config'), { expoPushToken: deleteField() }).catch(() => undefined),
        updateDoc(doc(this.db, 'users', uid), { expoPushToken: deleteField() }).catch(() => undefined),
      ]);
    }
    await signOut(this.auth);
  }

  async refreshVerification(): Promise<boolean> {
    const user = this.auth.currentUser;
    if (!user) return false;
    await reload(user);
    // Token nuevo para que las reglas de seguridad vean el correo verificado.
    if (user.emailVerified) await user.getIdToken(true);
    return user.emailVerified;
  }

  async resendVerification(): Promise<void> {
    if (this.auth.currentUser) await sendEmailVerification(this.auth.currentUser);
  }

  async sendPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      throw toDomainError(error);
    }
  }

  /** Crea (o completa) el documento del perfil y resguarda los datos sensibles en /private/config. */
  private async createProfile(
    user: User,
    name: string,
    group: string,
    career?: Student['career'],
    recordTerms = false,
    semester?: string,
  ): Promise<void> {
    const normalizedSemester = normalizeSemester(semester);
    await setDoc(
      doc(this.db, 'users', user.uid),
      {
        name,
        group,
        ...(career ? { career } : {}),
        ...(normalizedSemester ? { semester: normalizedSemester } : {}),
        createdAt: serverTimestamp(),
        email: deleteField(),
        expoPushToken: deleteField(),
      },
      { merge: true },
    );
    const privatePayload: Record<string, unknown> = {
      email: user.email ?? '',
      ...(recordTerms ? { termsAcceptedAt: serverTimestamp(), termsVersion: '1.0' } : {}),
    };
    const writePrivate = setDoc(doc(this.db, 'users', user.uid, 'private', 'config'), privatePayload, { merge: true });
    if (recordTerms) {
      await writePrivate;
    } else {
      await writePrivate.catch(() => undefined);
    }
  }

  async deleteAccount(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new DomainError('No hay sesión activa.', 'auth');
    try {
      // Validamos frescura de sesión antes de borrar documentos en Firestore para no dejar cuentas huérfanas.
      const tokenResult = await user.getIdTokenResult(true);
      const authTimeSec = Number(tokenResult.claims?.auth_time ?? 0);
      if (authTimeSec > 0 && Date.now() / 1000 - authTimeSec > 270) {
        throw new DomainError('Por seguridad, cierra sesión e inicia de nuevo antes de eliminar tu cuenta.', 'auth');
      }
      // Eliminamos primero los datos en Firestore sin silenciar errores de red/permisos para evitar perfiles huérfanos.
      await deleteDoc(doc(this.db, 'users', user.uid, 'private', 'config')).catch((err: unknown) => {
        const code = (err as { code?: string })?.code;
        if (code !== 'not-found' && code !== 'permission-denied') throw err;
      });
      await deleteDoc(doc(this.db, 'users', user.uid));
      await deleteUser(user);
    } catch (error) {
      if (error instanceof DomainError) throw error;
      const code = (error as { code?: string })?.code;
      if (code === 'auth/requires-recent-login') {
        throw new DomainError('Por seguridad, cierra sesión e inicia de nuevo antes de eliminar tu cuenta.', 'auth');
      }
      throw toDomainError(error);
    }
  }
}
