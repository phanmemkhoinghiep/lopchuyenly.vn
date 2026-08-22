import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider, type User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import { api, setToken, getToken } from './api';

export interface BackendProfile {
  id: number;
  name: string;
  email?: string | null;
  gmail?: string | null;
  nickname?: string | null;
  role: 'admin' | 'member' | 'teacher' | 'guest';
  is_active: number;
  avatar_url?: string | null;
}

interface AuthState {
  user: User | null;
  profile: BackendProfile | null;
  isGuest: boolean;
  isMember: boolean;
  loading: boolean;
  configured: boolean;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<BackendProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    if (!getToken()) {
      setProfile(null);
      return;
    }
    try {
      const p = await api.get<BackendProfile>('/auth/me');
      setProfile(p);
    } catch {
      setProfile(null);
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      // Sau khi Firebase auth thay đổi → fetch profile backend
      if (u && getToken()) fetchProfile();
      else setProfile(null);
    });
    return () => unsub();
  }, []);

  const value = useMemo<AuthState>(() => {
    const isGuest = profile?.role === 'guest';
    const isMember = !!profile && profile.role !== 'guest';
    return {
      user,
      profile,
      isGuest,
      isMember,
      loading,
      configured: isFirebaseConfigured,
      signIn: async () => {
        if (!auth) throw new Error('Firebase chưa cấu hình');
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        const fbUser = result.user;
        const email = fbUser?.email;
        if (email) {
          const resp = await api.post<{ token: string; user: any; is_guest?: boolean }>(
            '/auth/login-by-email',
            {
              email,
              name: fbUser.displayName || '',
              google_id: fbUser.uid,
              avatar: fbUser.photoURL || '',
            },
          );
          setToken(resp.token);
          await fetchProfile();
        }
      },
      signOutUser: async () => {
        if (auth) await signOut(auth);
        setToken(null);
        setProfile(null);
      },
    };
  }, [user, profile, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải n�m trong AuthProvider');
  return ctx;
}