"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { loadCachedData, refresh } from "@/services/_core";
import { useAuthStore } from "@/stores/auth-store";
import { useDataStore } from "@/stores/data-store";
import { usePendataanStore } from "@/stores/pendataan-store";
import { useUiStore } from "@/stores/ui-store";
import type { SessionUser } from "@/types";

let started: Promise<void> | null = null;

/** Memeriksa sesi ke server (cookie httpOnly). Dipakai halaman login dan root; halaman aplikasi memakai sesi dari data awal. */
export function checkSession(): Promise<void> {
  started ??= (async () => {
    await useUiStore.persist.rehydrate();
    try {
      const r = await api<{ authenticated: boolean; user: SessionUser | null }>("/api/auth/session", {}, { admin: false });
      useAuthStore.getState().setSession(r.authenticated ? r.user : null);
    } catch { useAuthStore.getState().setSession(null); }
  })();
  return started;
}

/** true setelah status sesi diketahui. Langsung true bila sesi sudah diketahui (mis. setelah login). */
export function useHydrated(): boolean {
  const [ready, setReady] = useState(() => useAuthStore.getState().checked);
  useEffect(() => { let on = true; checkSession().finally(() => { if (on) setReady(true); }); return () => { on = false; }; }, []);
  return ready;
}

/**
 * Memuat data dari database sekali saat aplikasi dibuka (tanpa polling). Data disegarkan setelah setiap perubahan,
 * dan ketika tab kembali aktif setelah lama ditinggalkan.
 */
export function useAppData(): { error: string | null; retry: () => void } {
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let on = true;
    useUiStore.persist.rehydrate();
    if (!useDataStore.getState().loaded) loadCachedData(); // tampilkan salinan terakhir dulu, lalu segarkan
    refresh().then(() => { if (on) setError(null); }, (e: unknown) => { if (on) setError(e instanceof Error ? e.message : "Gagal memuat data."); });
    void usePendataanStore.getState().refresh();
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 120_000) { void refresh().catch(() => undefined); void usePendataanStore.getState().refresh(); }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => { on = false; document.removeEventListener("visibilitychange", onVis); };
  }, [tick]);
  return { error, retry: () => setTick((x) => x + 1) };
}
