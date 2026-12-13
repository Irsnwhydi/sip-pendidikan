import pg, { type PoolClient, type QueryResultRow } from "pg";
import { ApiError } from "./http";

// Tanggal tetap string (YYYY-MM-DD), bigint/numeric menjadi angka.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(20, (v) => Number(v));
pg.types.setTypeParser(1700, (v) => Number(v));

const g = globalThis as unknown as { __sipPool?: pg.Pool };

/** Koneksi ke PostgreSQL Supabase (DATABASE_URL). Gunakan "Transaction pooler" untuk hosting serverless. */
export function pool(): pg.Pool {
  if (g.__sipPool) return g.__sipPool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new ApiError(503, "DATABASE_URL belum diisi. Ikuti docs/PANDUAN_SUPABASE.md untuk menghubungkan Supabase.");
  const local = /localhost|127\.0\.0\.1/.test(url);
  const p = new pg.Pool({
    connectionString: url, ssl: local ? false : { rejectUnauthorized: false }, max: 5, idleTimeoutMillis: 30_000,
    // Batas waktu agar permintaan tidak menggantung bila jaringan/database lambat.
    connectionTimeoutMillis: 10_000, query_timeout: 20_000, keepAlive: true,
  });
  p.on("error", (e) => console.error("[db] koneksi idle terputus:", e.message)); // jangan sampai menjatuhkan proses
  return (g.__sipPool = p);
}

function toApiError(e: unknown): ApiError {
  const msg = (e as Error).message ?? "";
  if (/timeout|timed out|ETIMEDOUT|ECONNRESET|terminated/i.test(msg)) return new ApiError(504, "Database tidak merespons tepat waktu. Silakan coba lagi.");
  if (/password authentication|ENOTFOUND|ECONNREFUSED/i.test(msg)) return new ApiError(503, "Tidak dapat terhubung ke database. Periksa DATABASE_URL.");
  return new ApiError(500, "Gagal mengakses database. Pastikan skema (supabase/migrations) sudah dijalankan.");
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  try { return (await pool().query<T>(text, params)).rows; }
  catch (e) {
    if (e instanceof ApiError) throw e;
    if ((e as { code?: string }).code && /^[0-9A-Z]{5}$/.test((e as { code: string }).code) && !/timeout/i.test((e as Error).message)) throw e; // galat SQL (mis. unique) ditangani pemanggil
    console.error("[db]", (e as Error).message);
    throw toApiError(e);
  }
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  let c: PoolClient;
  try { c = await pool().connect(); } catch (e) { if (e instanceof ApiError) throw e; throw toApiError(e); }
  try {
    await c.query("begin");
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => undefined);
    if (e instanceof ApiError || (e as { code?: string }).code) throw e;
    throw toApiError(e);
  } finally { c.release(); }
}
