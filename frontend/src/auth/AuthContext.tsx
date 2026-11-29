import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearStoredSession,
  getStoredToken,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../api/client';
import { authApi } from '../api/endpoints';
import type { AuthUser, LoginDto, UserProfile } from '../api/types';

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (dto: LoginDto) => Promise<AuthUser>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
    setProfile(null);
    setIsInitializing(false);
    queryClient.clear();
  }, [queryClient]);

  const refreshProfile = useCallback(async () => {
    if (!getStoredToken()) {
      setProfile(null);
      return;
    }
    const me = await authApi.me();
    setProfile(me);
    const updatedUser: AuthUser = {
      dni_nit: me.dni_nit,
      correo: me.correo,
      nombres: me.nombres,
      apellidos: me.apellidos,
      rol: me.rol,
      id_sede: me.id_sede ?? null,
    };
    setUser(updatedUser);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
  }, []);

  useEffect(() => {
    return registerUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const currentToken = getStoredToken();
      if (!currentToken) {
        if (active) setIsInitializing(false);
        return;
      }

      try {
        await refreshProfile();
      } catch {
        // Si el token expiró o es inválido, client.ts ejecuta logout en 401;
        // aquí aseguramos limpieza ante cualquier otro fallo de hidratación inicial.
        if (active && !getStoredToken()) {
          setToken(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (active) setIsInitializing(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const login = useCallback(
    async (dto: LoginDto): Promise<AuthUser> => {
      const response = await authApi.login(dto);
      localStorage.setItem(TOKEN_STORAGE_KEY, response.access_token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
      setToken(response.access_token);
      setUser(response.user);
      queryClient.clear();

      try {
        const me = await authApi.me();
        setProfile(me);
      } catch {
        // El usuario base ya está autenticado; el perfil extendido puede recargarse luego
      }

      return response.user;
    },
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      profile,
      isAuthenticated: Boolean(token && user),
      isInitializing,
      login,
      logout,
      refreshProfile,
    }),
    [token, user, profile, isInitializing, login, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
