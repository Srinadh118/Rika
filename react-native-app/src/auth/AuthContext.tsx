import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type User } from './api';

const REFRESH_KEY = 'daily-tracker.refresh-token';
type AuthContextValue = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; register: (email: string, password: string) => Promise<void>; logout: () => Promise<void> };
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);

  const accept = useCallback(async (session: { data: { accessToken: string; refreshToken: string; user: User } }) => {
    await SecureStore.setItemAsync(REFRESH_KEY, session.data.refreshToken);
    setRefreshToken(session.data.refreshToken);
    setUser(session.data.user);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(REFRESH_KEY);
        if (!stored) return;
        const session = await authApi.refresh(stored);
        const current = await authApi.me(session.data.accessToken);
        if (active) await accept({ data: { ...session.data, user: current.data.user } });
      } catch (cause) {
        if (cause instanceof Error && 'status' in cause && cause.status === 401) {
          await SecureStore.deleteItemAsync(REFRESH_KEY);
        }
        if (active) { setUser(null); setRefreshToken(null); }
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [accept]);

  const authenticate = useCallback(async (email: string, password: string, mode: 'login' | 'register') => {
    await accept(await authApi.authenticate(email, password, mode));
  }, [accept]);
  const login = useCallback((email: string, password: string) => authenticate(email, password, 'login'), [authenticate]);
  const register = useCallback((email: string, password: string) => authenticate(email, password, 'register'), [authenticate]);
  const logout = useCallback(async () => {
    const current = refreshToken || await SecureStore.getItemAsync(REFRESH_KEY);
    try { if (current) await authApi.logout(current); }
    finally { await SecureStore.deleteItemAsync(REFRESH_KEY); setRefreshToken(null); setUser(null); }
  }, [refreshToken]);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
