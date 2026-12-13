import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useDataStore, type DataPayload } from "@/stores/data-store";
import type { Bootstrap } from "@/types";

export const getState = () => useDataStore.getState();

const CACHE_KEY = "sip-data-cache-v1";

/** Salinan data terakhir di perangkat: halaman langsung tampil saat dibuka lagi, lalu disegarkan di latar belakang. */
export function loadCachedData(): boolean {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return false;
    const c = JSON.parse(raw) as { v: number; data: DataPayload };
    if (c.v !== 1 || !c.data?.schools || !c.data?.settings) return false;
    useDataStore.getState().setAll(c.data);
    return true;
  } catch { return false; }
}
export function clearDataCache(): void { try { localStorage.removeItem(CACHE_KEY); } catch { /* abaikan */ } }
function saveCache(data: DataPayload): void { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ v: 1, data })); } catch { /* penyimpanan penuh: abaikan */ } }

let inflight: Promise<void> | null = null;

/**
 * Memuat ulang data dari database. Permintaan bersamaan digabung menjadi satu.
 * fresh = true melewati cache server (dipakai setelah menyimpan perubahan).
 */
export function refresh(fresh = false): Promise<void> {
  const run = () => api<Bootstrap>(`/api/data${fresh ? "?fresh=1" : ""}`, {}, { timeout: 20_000, retries: 1 }).then((b) => {
    const { user, ...data } = b;
    useAuthStore.getState().setSession(user);
    useDataStore.getState().setAll(data);
    saveCache(data);
  });
  if (inflight) return fresh ? inflight.catch(() => undefined).then(() => refresh(true)) : inflight;
  inflight = run().finally(() => { inflight = null; });
  return inflight;
}

/** Mengubah data di server lalu menyegarkan salinan klien. Galat selalu dilempar ulang ke pemanggil. */
export async function mutate(method: "POST" | "PUT" | "DELETE", url: string, body?: unknown, success?: { title: string; description?: string }): Promise<void> {
  try {
    await api(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    if (!(e instanceof ApiClientError && (e.status === 422 || e.status === 409))) toast.error("Gagal menyimpan", { description: e instanceof Error ? e.message : undefined });
    throw e;
  }
  await refresh(true).catch(() => toast.warning("Data tersimpan, tetapi tampilan belum diperbarui. Muat ulang halaman."));
  if (success) toast.success(success.title, { description: success.description });
}
