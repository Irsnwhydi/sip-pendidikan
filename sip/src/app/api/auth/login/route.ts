import { createSessionValue, loginWithSupabase, SESSION_COOKIE } from "@/server/auth";
import { bootstrapBody } from "@/server/data";
import { query } from "@/server/db";
import { ApiError, clientIp, handle, json, rateLimit, readJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = handle(async (req: Request) => {
  rateLimit(`login:${clientIp(req)}`, 10);
  const body = (await readJson(req, 2000)) as { email?: unknown; password?: unknown };
  if (typeof body.email !== "string" || typeof body.password !== "string" || !body.email || !body.password) throw new ApiError(400, "Email dan kata sandi wajib diisi.");
  // Koneksi database dipanaskan bersamaan dengan autentikasi sehingga dashboard langsung siap setelah login.
  const warm = query("select 1").catch(() => undefined);
  const user = await loginWithSupabase(body.email.trim(), body.password);
  await warm;
  void bootstrapBody().catch(() => undefined); // isi cache data awal di latar belakang
  const { value, maxAge } = createSessionValue(user);
  const res = json({ user });
  res.cookies.set(SESSION_COOKIE, value, { httpOnly: true, sameSite: "lax", path: "/", maxAge, secure: new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https" });
  return res;
});
