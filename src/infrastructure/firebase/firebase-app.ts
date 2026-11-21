import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth, initializeAuth, type Auth, type Persistence } from 'firebase/auth';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { Platform } from 'react-native';

import type { Env } from '../env';

// Metro carga la versión React Native de @firebase/auth, que incluye esta función;
// los tipos de TypeScript solo describen la versión web, por eso se importa así.
const resolveReactNativePersistence = () => {
  if (Platform.OS === 'web') return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const authModule = require('@firebase/auth') as {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
  };
  return authModule.getReactNativePersistence?.(AsyncStorage) ?? null;
};

export type FirebaseServices = { app: FirebaseApp; auth: Auth; db: Firestore; storage: FirebaseStorage };

/**
 * Inicializa Firestore con caché persistente en Web (IndexedDB) y long-polling auto-detectado
 * para evitar pérdidas de perfil/feed cuando iOS PWA suspende o reinicia rápido la app.
 */
const resolveFirestore = (app: FirebaseApp): Firestore => {
  try {
    if (Platform.OS === 'web') {
      try {
        return initializeFirestore(app, {
          localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
          experimentalAutoDetectLongPolling: true,
        });
      } catch {
        return initializeFirestore(app, {
          localCache: memoryLocalCache(),
          experimentalAutoDetectLongPolling: true,
        });
      }
    }
    return initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch {
    return getFirestore(app);
  }
};

let instance: FirebaseServices | null = null;

/** Singleton: Firebase se inicializa una sola vez y la sesión persiste en el dispositivo o navegador. */
export const getFirebase = (config: Env['firebase']): FirebaseServices => {
  if (instance) return instance;
  const app = getApps().length ? getApp() : initializeApp(config);
  let auth: Auth;
  try {
    const persistence = resolveReactNativePersistence();
    auth = persistence ? initializeAuth(app, { persistence }) : getAuth(app);
  } catch {
    auth = getAuth(app);
  }
  instance = { app, auth, db: resolveFirestore(app), storage: getStorage(app) };
  return instance;
};
