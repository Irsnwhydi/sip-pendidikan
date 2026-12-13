import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { SessionUser } from "@/types";
import { ApiError } from "./http";
import { getSecret } from "./secret";

export const SESSION_COOKIE = "sip_admin";
const SESSION_SECONDS = 8 * 60 * 60;

const sign = (payload: string) => createHmac("sha256", getSecret()).update(`session:${payload}`).digest("base64url");
const safeEq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Login Admin SIP memakai Supabase Auth (email + kata sandi). Hanya ADMIN_EMAIL yang diizinkan. */
export async function loginWithSupabase(email: string, password: string): Promise<SessionUser> {
  const base = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!base || !anon || !adminEmail) throw new ApiError(503, "Supabase Auth belum dikonfigurasi (SUPABASE_URL, SUPABASE_ANON_KEY, ADMIN_EMAIL). Lihat docs/PANDUAN_SUPABASE.md.");
  // Satu kali percobaan ulang otomatis untuk gangguan jaringan sesaat (mis. cold start); kata sandi salah tidak diulang.
  let res: Response | null = null;
  for (let attempt = 0; attempt < 2 && !res; attempt++) {
    try {
      res = await fetch(`${base.replace(/\/$/, "")}/auth/v1/token?grant_type=password`, {
        method: "POST", headers: { "Content-Type": "application/json", apikey: anon }, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(8000),
      });
    } catch { if (attempt === 1) throw new ApiError(502, "Tidak dapat menghubungi Supabase Auth. Periksa koneksi lalu coba lagi."); }
  }
  if (!res) throw new ApiError(502, "Tidak dapat menghubungi Supabase Auth.");
  if (res.status >= 500) throw new ApiError(502, "Supabase Auth sedang bermasalah. Coba lagi sebentar.");
  if (res.status === 401 && /api key/i.test(await res.clone().text())) throw new ApiError(503, "SUPABASE_ANON_KEY tidak valid. Periksa .env.local.");
  const body = (await res.json()) as { user?: { id?: string; email?: string } };
  const got = body.user?.email?.toLowerCase();
  if (!body.user?.id || !got) throw new ApiError(401, "Email atau kata sandi tidak sesuai.");
  if (got !== adminEmail) throw new ApiError(403, "Akun ini tidak memiliki akses Admin SIP.");
  return { id: body.user.id, email: got, role: "Admin SIP" };
}

export function createSessionValue(u: SessionUser): { value: string; maxAge: number } {
  const payload = Buffer.from(JSON.stringify({ id: u.id, email: u.email, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString("base64url");
  return { value: `${payload}.${sign(payload)}`, maxAge: SESSION_SECONDS };
}

export function readSession(value: string | undefined): SessionUser | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig || !safeEq(sig, sign(payload))) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, "base64url").toString()) as { id: string; email: string; exp: number };
    return d.exp > Date.now() / 1000 ? { id: d.id, email: d.email, role: "Admin SIP" } : null;
  } catch { return null; }
}

export async function currentUser(): Promise<SessionUser | null> {
  return readSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Wajib dipanggil di setiap endpoint admin. Menolak permintaan lintas asal pada metode yang mengubah data. */
export async function requireAdmin(req: Request): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new ApiError(401, "Sesi admin tidak valid. Silakan masuk kembali.");
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== req.headers.get("host")) throw new ApiError(403, "Permintaan ditolak.");
  }
  return u;
}
