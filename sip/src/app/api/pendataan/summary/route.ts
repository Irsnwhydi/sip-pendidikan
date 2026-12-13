import { requireAdmin } from "@/server/auth";
import { handle, json } from "@/server/http";
import { statusCounts } from "@/server/pendataan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request) => { await requireAdmin(req); return json({ counts: await statusCounts() }); });
