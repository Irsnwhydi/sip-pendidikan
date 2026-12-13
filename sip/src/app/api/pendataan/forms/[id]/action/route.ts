import { requireAdmin } from "@/server/auth";
import { handle, json, readJson } from "@/server/http";
import { performAction } from "@/server/pendataan";
import type { AdminAction } from "@/types/pendataan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireAdmin(req);
  return json({ form: await performAction(user, (await ctx.params).id, (await readJson(req, 5000)) as AdminAction) });
});
