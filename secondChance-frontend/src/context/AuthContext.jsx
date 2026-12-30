import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_ENDPOINTS, STORAGE_KEYS } from '../constants/appConstants';
import { apiClient } from '../services/apiClient';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredToken() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

function persistSession(token, user) {
  window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  window.localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(user));
}

function clearStoredSession() {
  window.localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  window.localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
}

/**
 * Provides authentication state, session restoration, and profile actions
 * backed by React Context and browser localStorage.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(readStoredToken);
  const [user, setUser] = useState(readStoredUser);
  const [isLoading, setIsLoading] = useState(() => Boolean(readStoredToken()));

  const applyAuthPayload = useCallback((payload) => {
    const safeUser = {
      id: payload.id,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      userName: payload.userName || payload.firstName,
    };
    persistSession(payload.authtoken, safeUser);
    setToken(payload.authtoken);
    setUser(safeUser);
    return safeUser;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const storedToken = readStoredToken();

    if (!storedToken) {
      setIsLoading(false);
      return undefined;
    }

    apiClient
      .get(API_ENDPOINTS.AUTH_ME, { token: storedToken })
      .then((profile) => {
        if (!cancelled) {
          persistSession(storedToken, profile);
          setUser(profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredSession();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const register = useCallback(
    async ({ firstName, lastName, email, password }) => {
      const payload = await apiClient.post(API_ENDPOINTS.AUTH_REGISTER, {
        firstName,
        lastName,
        email,
        password,
      });
      return applyAuthPayload(payload);
    },
    [applyAuthPayload]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const payload = await apiClient.post(API_ENDPOINTS.AUTH_LOGIN, {
        email,
        password,
      });
      return applyAuthPayload(payload);
    },
    [applyAuthPayload]
  );

  const updateProfile = useCallback(
    async (updates) => {
      const payload = await apiClient.put(API_ENDPOINTS.AUTH_UPDATE, updates);
      return applyAuthPayload(payload);
    },
    [applyAuthPayload]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isLoading,
      register,
      login,
      logout,
      updateProfile,
    }),
    [token, user, isLoading, register, login, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Consumes the SecondChance authentication context.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
