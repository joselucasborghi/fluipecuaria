'use client';

import type { LoginInput, RegisterInput } from '@flui/shared';
import type { UserSummary } from '@flui/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { API_BASE } from '../lib/utils';

interface AuthContextValue {
  token: string | null;
  user: UserSummary | null;
  loading: boolean;
  login: (payload: LoginInput) => Promise<void>;
  register: (payload: RegisterInput) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  selectedPropertyId: string | null;
  setSelectedPropertyId: (id: string | null) => void;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'fluipecuaria.token';
const PROPERTY_KEY = 'fluipecuaria.property';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPropertyId, setSelectedPropertyIdState] = useState<string | null>(null);

  const savePropertySelection = useCallback((value: string | null) => {
    setSelectedPropertyIdState(value);
    if (value) {
      localStorage.setItem(PROPERTY_KEY, value);
    } else {
      localStorage.removeItem(PROPERTY_KEY);
    }
  }, []);

  const applyDefaultProperty = useCallback((profile: UserSummary | null) => {
    if (!profile) {
      savePropertySelection(null);
      return;
    }
    const stored = localStorage.getItem(PROPERTY_KEY);
    const fallback = profile.properties[0]?.id ?? null;
    if (stored && profile.properties.some((property) => property.id === stored)) {
      setSelectedPropertyIdState(stored);
    } else {
      savePropertySelection(fallback);
    }
  }, [savePropertySelection]);

  const fetchProfile = useCallback(
    async (accessToken: string) => {
      const response = await fetch(`${API_BASE}/v1/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Falha ao carregar perfil');
      }

      const data = (await response.json()) as UserSummary;
      setUser(data);
      applyDefaultProperty(data);
    },
    [applyDefaultProperty]
  );

  const refreshProfile = useCallback(async () => {
    if (!token) {
      return;
    }
    try {
      await fetchProfile(token);
    } catch (error) {
      console.error(error);
      logout();
    }
  }, [fetchProfile, token]);

  const loadFromStorage = useCallback(async () => {
    const storedToken = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    if (!storedToken) {
      setLoading(false);
      return;
    }

    setToken(storedToken);
    try {
      await fetchProfile(storedToken);
    } catch (error) {
      console.error(error);
      logout();
    } finally {
      setLoading(false);
    }
  }, [fetchProfile]);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const login = useCallback(
    async (payload: LoginInput) => {
      const response = await fetch(`${API_BASE}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Credenciais inválidas');
      }

      const { accessToken } = (await response.json()) as { accessToken: string };
      localStorage.setItem(TOKEN_KEY, accessToken);
      setToken(accessToken);
      await fetchProfile(accessToken);
    },
    [fetchProfile]
  );

  const register = useCallback(
    async (payload: RegisterInput) => {
      const response = await fetch(`${API_BASE}/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Não foi possível registrar');
      }

      const { accessToken } = (await response.json()) as { accessToken: string };
      localStorage.setItem(TOKEN_KEY, accessToken);
      setToken(accessToken);
      await fetchProfile(accessToken);
    },
    [fetchProfile]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    savePropertySelection(null);
    queryClient.clear();
  }, [queryClient, savePropertySelection]);

  const apiFetch = useCallback(
    async (input: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const response = await fetch(`${API_BASE}${input}`, {
        ...init,
        headers
      });

      if (response.status === 401) {
        logout();
        throw new Error('Sessão expirada');
      }

      return response;
    },
    [logout, token]
  );

  useEffect(() => {
    if (!token) {
      setLoading(false);
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      loading,
      login,
      register,
      logout,
      refreshProfile,
      selectedPropertyId,
      setSelectedPropertyId: savePropertySelection,
      apiFetch
    }),
    [apiFetch, loading, login, logout, refreshProfile, register, savePropertySelection, selectedPropertyId, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
