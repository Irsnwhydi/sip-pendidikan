import { requireAdmin } from "@/server/auth";
import { handle, json } from "@/server/http";
import { getDetail } from "@/server/pendataan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin(req);
  return json({ form: await getDetail((await ctx.params).id) });
});
