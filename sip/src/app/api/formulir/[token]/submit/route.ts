import { clientIp, handle, json, rateLimit, readJson } from "@/server/http";
import { publicSubmit } from "@/server/pendataan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {
  rateLimit(`pub:${clientIp(req)}`, 30);
  return json({ form: await publicSubmit((await ctx.params).token, await readJson(req)) });
});
