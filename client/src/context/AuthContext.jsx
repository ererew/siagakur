import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getAuthToken,
  getCurrentUser,
  loginAccount,
  registerAccount,
  setAuthToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export function defaultHomeForRole(role) {
  if (role === 'PEMBINA_UMKM') return '/pembina';
  if (role === 'BANK_ANALYST') return '/bank';
  if (role === 'SUPER_ADMIN') return '/admin';
  return '/workspace';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfiles, setUserProfiles] = useState([]);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()));

  const refreshSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setUserProfiles([]);
      setAuthLoading(false);
      return null;
    }

    try {
      const session = await getCurrentUser();
      setUser(session.user);
      setUserProfiles(session.profiles || []);
      return session.user;
    } catch {
      setAuthToken('');
      setUser(null);
      setUserProfiles([]);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async ({ email, password }) => {
    const session = await loginAccount({ email, password });
    setAuthToken(session.token);
    setUser(session.user);
    setUserProfiles(session.profiles || []);
    return session;
  }, []);

  const register = useCallback(async (payload) => {
    const session = await registerAccount(payload);
    setAuthToken(session.token);
    setUser(session.user);
    setUserProfiles(session.profiles || []);
    return session;
  }, []);

  const logout = useCallback(() => {
    setAuthToken('');
    setUser(null);
    setUserProfiles([]);
  }, []);

  const value = useMemo(
    () => ({
      user,
      userProfiles,
      authLoading,
      login,
      register,
      logout,
      refreshSession,
    }),
    [user, userProfiles, authLoading, login, register, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
