import { requireAdmin } from "@/server/auth";
import { handle, json, readJson } from "@/server/http";
import { createOrGetForm, listForms } from "@/server/pendataan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request) => { await requireAdmin(req); return json({ forms: await listForms() }); });

export const POST = handle(async (req: Request) => {
  await requireAdmin(req);
  const b = (await readJson(req, 10_000)) as { schoolId?: string; days?: number; wa?: string; email?: string };
  return json({ form: await createOrGetForm({ schoolId: String(b.schoolId ?? ""), days: Number(b.days ?? 14), wa: String(b.wa ?? "").slice(0, 20).trim(), email: String(b.email ?? "").slice(0, 120).trim() }) });
});
