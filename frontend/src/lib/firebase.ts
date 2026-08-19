import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string,
};

export const isFirebaseConfigured = Boolean(cfg.apiKey && cfg.projectId);

let _auth: Auth | null = null;

if (isFirebaseConfigured) {
  const apps = getApps();
  const app: FirebaseApp = apps.length > 0 ? apps[0] : initializeApp(cfg as any);
  _auth = getAuth(app);
}

export const auth = _auth;