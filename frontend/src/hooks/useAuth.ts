import { useCallback, useEffect, useState } from 'react';
import { ApiRequestError, api } from '../api/client';
import type { User } from '../types/boxOffice';

const TOKEN_STORAGE_KEY = 'biglietti_token';
const USER_STORAGE_KEY = 'biglietti_user';

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function useAuth(onSessionChanged?: () => void) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<User | null>(readStoredUser);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const persistAuth = useCallback((nextUser: User | null, nextToken: string | null) => {
    setUser(nextUser);
    setToken(nextToken);
    if (nextUser && nextToken) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api
      .me(token)
      .then((freshUser) => {
        if (!cancelled) {
          persistAuth(freshUser, token);
        }
      })
      .catch((err) => {
        if (!cancelled && err instanceof ApiRequestError && err.status === 401) {
          persistAuth(null, null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, persistAuth]);

  const openAuthModal = useCallback((mode: 'login' | 'register') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleUnauthorized = useCallback(() => {
    persistAuth(null, null);
    openAuthModal('login');
  }, [persistAuth, openAuthModal]);

  const handleLogin = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await api.login(email, password);
      persistAuth(res.user, res.token);
      onSessionChanged?.();
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (name: string, email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await api.register(name, email, password);
      persistAuth(res.user, res.token);
      onSessionChanged?.();
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await api.logout(token).catch(() => {});
    }
    persistAuth(null, null);
    onSessionChanged?.();
  };

  return {
    user,
    token,
    authModalOpen,
    authModalMode,
    authBusy,
    authError,
    setAuthModalOpen,
    clearAuthError: () => setAuthError(null),
    openAuthModal,
    handleUnauthorized,
    handleLogin,
    handleRegister,
    handleLogout,
  };
}
