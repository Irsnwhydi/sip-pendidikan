import { useAuthStore } from "@/stores/auth-store";

export class ApiClientError extends Error {
  constructor(public status: number, message: string, public issues?: { path: string; message: string }[], public network = false) { super(message); }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Options {
  /** false untuk endpoint publik/login: 401 tidak memaksa kembali ke halaman login. */
  admin?: boolean;
  /** Batas waktu satu percobaan (ms). */
  timeout?: number;
  /** Jumlah percobaan ulang untuk gangguan jaringan/5xx. Hanya aman untuk permintaan idempoten (GET, simpan draft, kirim idempoten). */
  retries?: number;
}

/**
 * Pembungkus fetch ke API server: batas waktu, percobaan ulang dengan jeda bertahap untuk gangguan sementara, dan pesan galat yang jelas.
 * Sesi admin berakhir (401) mengembalikan pengguna ke halaman login.
 */
export async function api<T>(url: string, init: RequestInit = {}, options: Options = {}): Promise<T> {
  const { admin = true, timeout = 25_000, retries = (init.method ?? "GET") === "GET" ? 2 : 0 } = options;
  let lastError: ApiClientError | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(600 * 2 ** (attempt - 1));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal, headers: { "Content-Type": "application/json", ...init.headers }, cache: "no-cache" });
      if (res.status === 304) throw new ApiClientError(304, "Tidak ada perubahan.");
      const body = (await res.json().catch(() => ({}))) as { error?: string; issues?: { path: string; message: string }[] } & Record<string, unknown>;
      if (res.ok) return body as T;
      const err = new ApiClientError(res.status, body.error ?? "Permintaan gagal.", body.issues);
      if (res.status === 401 && admin && typeof window !== "undefined") { useAuthStore.getState().logout(); try { localStorage.removeItem("sip-data-cache-v1"); } catch { /* abaikan */ } window.location.href = "/login"; }
      if (res.status >= 502 && res.status <= 504 && attempt < retries) { lastError = err; continue; }
      throw err;
    } catch (e) {
      if (e instanceof ApiClientError) { if (e.status === 304) throw e; if (!e.network) throw e; lastError = e; continue; }
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      lastError = new ApiClientError(0, offline ? "Tidak ada koneksi internet." : ctrl.signal.aborted ? "Server terlalu lama merespons." : "Gagal terhubung ke server.", undefined, true);
    } finally { clearTimeout(timer); }
  }
  throw lastError ?? new ApiClientError(0, "Permintaan gagal.", undefined, true);
}
