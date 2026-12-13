// Membuat akun Admin SIP di Supabase Auth (email sudah terkonfirmasi).
// Pakai: npm run admin:create -- email@dinas.go.id KataSandiKuat123
import { loadEnv } from "./env.mjs";

loadEnv();
const [email, password] = process.argv.slice(2);
const base = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!base || !key) { console.error("SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env.local"); process.exit(1); }
if (!email || !password || password.length < 8) { console.error("Pakai: npm run admin:create -- <email> <kata-sandi-min-8-karakter>"); process.exit(1); }

const res = await fetch(`${base.replace(/\/$/, "")}/auth/v1/admin/users`, {
  method: "POST",
  headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
  body: JSON.stringify({ email, password, email_confirm: true }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok) { console.error("Gagal membuat admin:", body.msg || body.message || body.error_description || res.status); process.exit(1); }
console.log(`Admin dibuat: ${body.email}. Pastikan ADMIN_EMAIL=${body.email} di .env.local.`);
