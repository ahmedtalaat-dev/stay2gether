"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "../lib/api";
import type { UserProfile } from "../types/index";

interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface SignupData {
  displayName: string;
  username: string;
  email: string;
  password: string;
  bio?: string;
}

interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  currentUser: UserProfile | null;
  isAuthenticated: boolean;
  setToken: (token: string | null) => void;
  setUser: (user: UserProfile | null) => void;
  setCurrentUser: (user: UserProfile | null) => void;
  login: (identifier: string, password: string) => Promise<AuthResponse>;
  signup: (data: SignupData) => Promise<AuthResponse>;
  authenticate: (token: string, user: UserProfile) => void;
  updateUser: (user: UserProfile) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const authenticate = useCallback((newToken: string, newUser: UserProfile) => {
    if (!newToken || !newUser) return;
    setToken(newToken);
    setUser(newUser);
  }, []);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const response = await apiFetch<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      authenticate(response.token, response.user);
      return response;
    },
    [authenticate],
  );

  const signup = useCallback(
    async (data: SignupData) => {
      const response = await apiFetch<AuthResponse>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(data),
      });
      authenticate(response.token, response.user);
      return response;
    },
    [authenticate],
  );

  const logout = useCallback(async () => {
    if (token) {
      await apiFetch("/api/auth/logout", {
        method: "POST",
        token,
      }).catch(() => {});
    }
    setToken(null);
    setUser(null);
  }, [token]);

  const updateUser = useCallback((updatedUser: UserProfile) => {
    setUser(updatedUser);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      currentUser: user,
      isAuthenticated: Boolean(token && user),
      setToken,
      setUser,
      setCurrentUser: setUser,
      login,
      signup,
      authenticate,
      updateUser,
      logout,
    }),
    [token, user, login, signup, authenticate, updateUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
