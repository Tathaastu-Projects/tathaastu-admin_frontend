"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isSessionExpired, useAuthStore } from "@/store/authStore";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const go = () => {
      const { isAuthenticated, token, logout } = useAuthStore.getState();
      if (token && isSessionExpired(token)) logout();
      const next = useAuthStore.getState();
      router.replace(next.isAuthenticated && next.token ? "/dashboard" : "/login");
    };
    if (useAuthStore.persist.hasHydrated()) {
      go();
      return;
    }
    return useAuthStore.persist.onFinishHydration(go);
  }, [router]);

  return null;
}

