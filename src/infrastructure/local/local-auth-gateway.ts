import { DomainError } from '@/domain/domain-error';
import type { AuthGateway, KeyValueStore, ProfileUpdate, Unsubscribe } from '@/domain/ports';
import { normalizeSemester, type SignInInput, type SignUpInput, type Student } from '@/domain/student';

type LocalAccount = {
  name: string;
  group: string;
  bio?: string;
  photoUrl?: string;
  avatarFrame?: Student['avatarFrame'];
  bannerTheme?: Student['bannerTheme'];
  moodStatus?: string;
  career?: Student['career'];
  semester?: string;
  pronouns?: string;
  featuredBadge?: string;
  favoriteReaction?: string;
  profileNote?: string;
  profileNoteUpdatedAt?: number;
  profileSong?: string;
  socialLinks?: Student['socialLinks'];
  pinnedMoments?: string[];
  interests?: string[];
  cardStyle?: Student['cardStyle'];
  showStreakBuddy?: boolean;
  expoPushToken?: string;
};
type LocalAccounts = Record<string, LocalAccount>;

const ACCOUNTS = 'flashly.local.accounts';
const SESSION = 'flashly.local.session';

const toStudent = (email: string, account: LocalAccount): Student => ({
  uid: 'local-' + email,
  email,
  name: account.name,
  group: account.group,
  bio: account.bio,
  photoUrl: account.photoUrl,
  avatarFrame: account.avatarFrame,
  bannerTheme: account.bannerTheme,
  moodStatus: account.moodStatus,
  career: account.career,
  semester: normalizeSemester(account.semester) ?? account.semester,
  pronouns: account.pronouns,
  featuredBadge: account.featuredBadge,
  favoriteReaction: account.favoriteReaction,
  profileNote: account.profileNote,
  profileNoteUpdatedAt: account.profileNoteUpdatedAt,
  profileSong: account.profileSong,
  socialLinks: account.socialLinks,
  pinnedMoments: account.pinnedMoments,
  interests: account.interests,
  cardStyle: account.cardStyle,
  showStreakBuddy: account.showStreakBuddy,
  expoPushToken: account.expoPushToken,
  // En modo demostración eres admin para poder probar el panel de eventos.
  isAdmin: true,
  verified: true,
});

/** Modo demostración: cuentas guardadas solo en el teléfono, sin contraseñas almacenadas. */
export class LocalAuthGateway implements AuthGateway {
  private listener: ((student: Student | null) => void) | null = null;

  constructor(private readonly store: KeyValueStore) {}

  observe(listener: (student: Student | null) => void): Unsubscribe {
    this.listener = listener;
    void this.restore();
    return () => {
      this.listener = null;
    };
  }

  async signIn({ email }: SignInInput): Promise<void> {
    const accounts = await this.store.get<LocalAccounts>(ACCOUNTS, {});
    const account = accounts[email];
    if (!account) throw new DomainError('No encontramos una cuenta con ese correo en este teléfono. Crea una.', 'auth/user-not-found');
    await this.store.set(SESSION, email);
    this.emit(toStudent(email, account));
  }

  async signUp({ name, group, career, semester, email }: SignUpInput): Promise<Student> {
    const accounts = await this.store.get<LocalAccounts>(ACCOUNTS, {});
    const normalizedSemester = normalizeSemester(semester) ?? (semester?.trim() || undefined);
    accounts[email] = { name, group, ...(career ? { career } : {}), ...(normalizedSemester ? { semester: normalizedSemester } : {}) };
    await this.store.set(ACCOUNTS, accounts);
    await this.store.set(SESSION, email);
    const student = toStudent(email, accounts[email]);
    this.emit(student);
    return student;
  }

  async signOut(): Promise<void> {
    await this.store.remove(SESSION);
    this.emit(null);
  }

  async deleteAccount(): Promise<void> {
    const email = await this.store.get<string | null>(SESSION, null);
    if (email) {
      const accounts = await this.store.get<LocalAccounts>(ACCOUNTS, {});
      delete accounts[email];
      await this.store.set(ACCOUNTS, accounts);
    }
    await this.store.remove(SESSION);
    this.emit(null);
  }

  async refreshVerification(): Promise<boolean> {
    return true;
  }

  async resendVerification(): Promise<void> {
    return undefined;
  }

  async sendPasswordReset(_email: string): Promise<void> {
    return undefined;
  }

  async updateProfile(data: ProfileUpdate): Promise<void> {
    const email = await this.store.get<string | null>(SESSION, null);
    if (!email) throw new DomainError('No hay sesión activa.', 'auth');
    const accounts = await this.store.get<LocalAccounts>(ACCOUNTS, {});
    if (!accounts[email]) return;
    const changes = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
    accounts[email] = { ...accounts[email], ...changes };
    await this.store.set(ACCOUNTS, accounts);
    this.emit(toStudent(email, accounts[email]));
  }

  private async restore(): Promise<void> {
    const email = await this.store.get<string | null>(SESSION, null);
    const accounts = await this.store.get<LocalAccounts>(ACCOUNTS, {});
    this.emit(email && accounts[email] ? toStudent(email, accounts[email]) : null);
  }

  private emit(student: Student | null): void {
    this.listener?.(student);
  }
}
