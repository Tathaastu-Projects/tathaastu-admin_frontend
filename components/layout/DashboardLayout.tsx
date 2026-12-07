"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSessionExpired, sessionExpiresAt, useAuthStore } from "@/store/authStore";
import Sidebar from "./Sidebar";
import TopNavbar from "./TopNavbar";
import Footer from "./Footer";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const token = useAuthStore((state) => state.token);
  const setSession = useAuthStore((state) => state.setSession);
  const logout = useAuthStore((state) => state.logout);
  const [hydrated, setHydrated] = useState(false);

  // Client-only rehydrate so hard refresh keeps the saved login
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await useAuthStore.persist.rehydrate();
      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Validate session with backend (password change / revoke → login)
  useEffect(() => {
    if (!hydrated || !token) return;
    let cancelled = false;

    const validate = async () => {
      try {
        const response = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const payload = await response.json().catch(() => null);
        if (cancelled) return;

        if (response.status === 401) {
          logout();
          router.replace("/login");
          return;
        }

        // Network / 5xx: keep local session — do not force logout
        if (!response.ok) return;

        const me = payload?.data;
        if (!me?.email) return;
        setSession(token, {
          id: me.id,
          name: me.name || "Admin",
          email: me.email,
          role: me.role || "admin",
          isDefault: Boolean(me.isDefault),
        });
      } catch {
        /* keep the saved session on transient errors */
      }
    };

    void validate();

    const onFocus = () => {
      void validate();
    };
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(() => {
      void validate();
    }, 60_000);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      window.clearInterval(interval);
    };
  }, [hydrated, token, setSession, logout, router]);

  // Only clear when JWT is truly past exp (not on decode quirks)
  useEffect(() => {
    if (!hydrated || !token) return;
    if (!isSessionExpired(token)) {
      const expiresAt = sessionExpiresAt(token);
      if (expiresAt == null) return;
      const delay = Math.min(Math.max(expiresAt - Date.now(), 0), 2_147_483_647);
      const timer = window.setTimeout(() => {
        logout();
        router.replace("/login");
      }, delay);
      return () => window.clearTimeout(timer);
    }
    logout();
    router.replace("/login");
  }, [hydrated, token, logout, router]);

  useEffect(() => {
    if (!hydrated) return;
    const session = useAuthStore.getState();
    if (!session.isAuthenticated || !session.token) {
      router.replace("/login");
    }
  }, [hydrated, isAuthenticated, token, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <div className="hidden md:block w-64 border-r border-gray-200 bg-white" />
        <div className="flex-1 p-6">
          <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
          <div className="mt-6 h-40 animate-pulse rounded-xl bg-gray-200" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-28 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-28 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-28 animate-pulse rounded-xl bg-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
        Redirecting to login…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopNavbar />
        <main className="pt-16 pb-20 min-h-screen">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
