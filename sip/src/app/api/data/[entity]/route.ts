import { requireAdmin } from "@/server/auth";
import * as d from "@/server/data";
import { ApiError, handle, json, readJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ entity: string }> };

export const POST = handle(async (req: Request, ctx: Ctx) => {
  await requireAdmin(req);
  if ((await ctx.params).entity !== "schools") throw new ApiError(404, "Data tidak dikenal.");
  await d.createSchool(await readJson(req, 50_000));
  return json({ ok: true });
});

export const PUT = handle(async (req: Request, ctx: Ctx) => {
  await requireAdmin(req);
  if ((await ctx.params).entity !== "settings") throw new ApiError(404, "Data tidak dikenal.");
  await d.updateSettings(await readJson(req, 50_000));
  return json({ ok: true });
});
