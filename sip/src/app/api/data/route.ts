import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth";
import { bootstrapBody } from "@/server/data";
import { handle } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Data awal. Disimpan singkat di memori server dan memakai ETag (304 bila tidak berubah).
 * ?fresh=1 melewati cache server (dipakai setelah menyimpan perubahan).
 * Kompresi gzip/brotli ditangani server/CDN (Vercel, Nginx, Caddy).
 */
export const GET = handle(async (req: Request) => {
  const user = await requireAdmin(req);
  const fresh = new URL(req.url).searchParams.get("fresh") === "1";
  const base = await bootstrapBody(fresh);
  const body = `${base.slice(0, -1)},"user":${JSON.stringify(user)}}`;
  const etag = `W/"${createHash("sha1").update(body).digest("base64url")}"`;
  const headers = { ETag: etag, "Cache-Control": "private, no-cache" };
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers });
  return new NextResponse(body, { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
});
