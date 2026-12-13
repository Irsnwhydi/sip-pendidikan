import { currentUser } from "@/server/auth";
import { handle, json } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = handle(async () => { const user = await currentUser(); return json({ authenticated: !!user, user }); });
