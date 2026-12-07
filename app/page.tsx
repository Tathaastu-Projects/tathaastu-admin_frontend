"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSessionExpired, useAuthStore } from "@/store/authStore";

export default function Home() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await useAuthStore.persist.rehydrate();
      if (cancelled) return;
      setReady(true);
      const { isAuthenticated, token, logout } = useAuthStore.getState();
      if (token && isSessionExpired(token)) {
        logout();
        router.replace("/login");
        return;
      }
      router.replace(isAuthenticated && token ? "/dashboard" : "/login");
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!ready) return null;
  return null;
}
