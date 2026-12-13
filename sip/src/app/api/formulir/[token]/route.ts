import { clientIp, handle, json, rateLimit, readJson } from "@/server/http";
import { publicGet, publicSaveDraft } from "@/server/pendataan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

/** Endpoint publik: sekolah mengakses formulir hanya lewat token pada link (tanpa akun/login). */
export const GET = handle(async (req: Request, ctx: Ctx) => {
  rateLimit(`pub:${clientIp(req)}`);
  return json({ form: await publicGet((await ctx.params).token) });
});

export const PUT = handle(async (req: Request, ctx: Ctx) => {
  rateLimit(`pub:${clientIp(req)}`);
  return json({ form: await publicSaveDraft((await ctx.params).token, await readJson(req)) });
});
