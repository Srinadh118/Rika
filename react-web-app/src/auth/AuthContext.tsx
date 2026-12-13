import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type User } from './api';

type AuthContextValue = { user: User | null; loading: boolean; accessToken: string | null; login: (email: string, password: string) => Promise<void>; register: (email: string, password: string) => Promise<void>; logout: () => Promise<void> };
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const accept = (session: { data: { accessToken: string; user: User } }) => {
    authApi.setAccessToken(session.data.accessToken);
    setAccessToken(session.data.accessToken);
    setUser(session.data.user);
  };

  useEffect(() => {
    let active = true;
    authApi.refresh().then(async (session) => {
      if (!active) return;
      const current = await authApi.me();
      if (active) accept({ data: { ...session.data, user: current.data.user } });
    }).catch(() => { if (active) { authApi.setAccessToken(null); setUser(null); setAccessToken(null); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const authenticate = useCallback(async (email: string, password: string, mode: 'login' | 'register') => {
    accept(await authApi.authenticate(email, password, mode));
  }, []);
  const login = useCallback((email: string, password: string) => authenticate(email, password, 'login'), [authenticate]);
  const register = useCallback((email: string, password: string) => authenticate(email, password, 'register'), [authenticate]);
  const logout = useCallback(async () => {
    try { await authApi.logout(); } finally { authApi.setAccessToken(null); setUser(null); setAccessToken(null); }
  }, []);

  const value = useMemo(() => ({ user, loading, accessToken, login, register, logout }), [user, loading, accessToken, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
