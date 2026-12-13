import { requireAdmin } from "@/server/auth";
import * as d from "@/server/data";
import { ApiError, handle, json, readJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ entity: string; id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function target(req: Request, ctx: Ctx) {
  await requireAdmin(req);
  const { entity, id } = await ctx.params;
  if (entity !== "schools") throw new ApiError(404, "Data tidak dikenal.");
  if (!UUID.test(id)) throw new ApiError(400, "ID tidak valid.");
  return id;
}

export const GET = handle(async (req: Request, ctx: Ctx) => json({ fasilitas: await d.schoolFacilities(await target(req, ctx)) }));

export const PUT = handle(async (req: Request, ctx: Ctx) => {
  const id = await target(req, ctx);
  await d.updateSchool(id, await readJson(req, 50_000));
  return json({ ok: true });
});

export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  await d.deleteSchool(await target(req, ctx));
  return json({ ok: true });
});
