import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type AdminUser = {
  id?: string;
  name: string;
  email: string;
  role: string;
  isDefault?: boolean;
};

export function sessionExpiresAt(token: string | null): number | null {
  if (!token) return null;
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = JSON.parse(atob(padded));
    const exp = Number(json?.exp);
    if (!Number.isFinite(exp)) return null;
    return exp * 1000;
  } catch {
    return null;
  }
}

export function isSessionExpired(token: string | null): boolean {
  if (!token) return true;
  const expiresAt = sessionExpiresAt(token);
  // If exp cannot be read, do NOT treat as expired — let /api/auth/me decide
  if (expiresAt == null) return false;
  return Date.now() >= expiresAt;
}

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: AdminUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setSession: (token: string, user: AdminUser) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      token: null,
      user: null,
      setSession: (token, user) =>
        set({
          isAuthenticated: true,
          token,
          user,
        }),
      login: async (email: string, password: string) => {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: String(email || "").trim(),
            password: String(password || ""),
          }),
        });
        type LoginPayload = {
          success?: boolean;
          message?: string;
          token?: string;
          user?: { id: string; name?: string; email: string; role?: string; isDefault?: boolean };
          data?: {
            token?: string;
            user?: { id: string; name?: string; email: string; role?: string; isDefault?: boolean };
          };
        };
        let payload: LoginPayload = {};
        try {
          const { parseApiJson } = await import("@/lib/parseApiJson");
          payload = await parseApiJson<LoginPayload>(response);
        } catch (err) {
          if (!response.ok) {
            throw new Error(err instanceof Error ? err.message : "Login failed");
          }
          throw err;
        }
        if (!response.ok || !payload?.success) {
          throw new Error(payload?.message || "Invalid email or password");
        }
        const user = payload.data?.user || payload.user;
        const token = payload.data?.token || payload.token;
        if (!user || !token) {
          throw new Error("Login response incomplete");
        }
        set({
          isAuthenticated: true,
          token,
          user: {
            id: user.id,
            name: user.name || "Admin",
            email: user.email,
            role: user.role || "admin",
            isDefault: Boolean(user.isDefault),
          },
        });
      },
      logout: () => {
        set({
          isAuthenticated: false,
          token: null,
          user: null,
        });
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      // Prevent Next.js SSR empty state from wiping a saved login on hard refresh
      skipHydration: true,
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        token: state.token,
        user: state.user,
      }),
    },
  ),
);
