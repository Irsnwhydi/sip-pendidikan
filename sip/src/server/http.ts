import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(public status: number, message: string, public issues?: { path: string; message: string }[]) { super(message); }
}

export const json = (data: unknown, init?: number | ResponseInit) =>
  NextResponse.json(data, typeof init === "number" ? { status: init } : init);

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response> | Response) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.message, issues: e.issues }, e.status);
      const code = (e as { code?: string }).code;
      if (code === "42P01" || code === "42703") return json({ error: "Skema database belum lengkap. Jalankan supabase/migrations/001_init.sql di SQL Editor Supabase." }, 500);
      if (code === "23505") return json({ error: "Data sudah ada (duplikat)." }, 409);
      if (code === "23503") return json({ error: "Data terkait tidak ditemukan." }, 409);
      console.error("[api]", e);
      return json({ error: "Terjadi kesalahan pada server." }, 500);
    }
  };
}

export async function readJson(req: Request, maxBytes = 120_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError(413, "Data terlalu besar.");
  try { return JSON.parse(text || "{}"); } catch { throw new ApiError(400, "Format data tidak valid."); }
}

const hits = new Map<string, number[]>();
/** Pembatas laju sederhana (dalam memori) untuk endpoint publik: maks. `limit` permintaan per menit per kunci. */
export function rateLimit(key: string, limit = 90): void {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= limit) throw new ApiError(429, "Terlalu banyak permintaan. Coba lagi sebentar.");
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
}

export const clientIp = (req: Request): string => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
