import { createHash } from "node:crypto";
import { ApiError } from "./http";

/** Rahasia penandatangan sesi dan token formulir. Wajib: SIP_SECRET (acak, min. 16 karakter). */
export function getSecret(): string {
  const s = process.env.SIP_SECRET;
  if (s && s.length >= 16) return s;
  const fallback = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (fallback) return createHash("sha256").update(`sip-secret:${fallback}`).digest("hex");
  throw new ApiError(503, "SIP_SECRET belum diisi pada environment server. Lihat docs/PANDUAN_SUPABASE.md.");
}
