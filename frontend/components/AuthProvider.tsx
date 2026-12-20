"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, refreshAccessToken, setAccessToken } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await refreshAccessToken();
      if (token) {
        try { setUser(await api<User>("/auth/me")); } catch { setUser(null); }
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const form = new URLSearchParams({ username: email.trim().toLowerCase(), password });
    const data = await api<{ access_token: string }>("/auth/login", { method: "POST", form, retryAuth: false });
    setAccessToken(data.access_token);
    setUser(await api<User>("/auth/me"));
  }, []);

  const loginDemo = useCallback(async () => {
    const data = await api<{ access_token: string }>("/auth/demo", { method: "POST", retryAuth: false });
    setAccessToken(data.access_token);
    setUser(await api<User>("/auth/me"));
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    await api("/auth/register", {
      method: "POST",
      body: { name: name.trim(), email: email.trim().toLowerCase(), password },
      retryAuth: false,
    });
    await login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    try { await api("/auth/logout", { method: "POST", retryAuth: false }); } catch {}
    setAccessToken(null);
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, loading, login, loginDemo, register, logout }}>{children}</Ctx.Provider>;
}
