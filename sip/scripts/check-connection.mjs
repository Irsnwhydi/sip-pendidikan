// Memeriksa koneksi aplikasi ke Supabase langkah demi langkah.
// Pakai: npm run db:check            (tanpa uji login)
//        npm run db:check -- --login (ditambah uji login Admin SIP; kata sandi ditanyakan, tidak disimpan)
import { existsSync } from "node:fs";
import readline from "node:readline";
import pg from "pg";
import { loadEnv, sslFor } from "./env.mjs";

const OK = "\x1b[32m✔\x1b[0m", BAD = "\x1b[31m✘\x1b[0m", WARN = "\x1b[33m!\x1b[0m";
let problems = 0;
const ok = (m) => console.log(`  ${OK} ${m}`);
const warn = (m) => console.log(`  ${WARN} ${m}`);
const bad = (m, fix) => { problems++; console.log(`  ${BAD} ${m}`); if (fix) console.log(`      → ${fix}`); };
const step = (n, t) => console.log(`\n[${n}/5] ${t}`);

const timeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${label}: tidak ada balasan dalam ${ms / 1000} detik`)), ms))]);

step(1, "Berkas konfigurasi");
const hasFile = existsSync(".env.local");
if (hasFile) ok("Berkas .env.local ditemukan"); else if (process.env.DATABASE_URL) warn("Berkas .env.local tidak ada; memakai environment sistem/hosting"); else bad("Berkas .env.local tidak ditemukan", "Salin .env.example menjadi .env.local (nama persis, tanpa .txt) di folder proyek, lalu isi nilainya.");
loadEnv();
const env = process.env;

step(2, "Isi variabel");
const need = ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_ANON_KEY", "ADMIN_EMAIL", "SIP_SECRET"];
for (const k of need) {
  const v = env[k];
  if (!v) bad(`${k} masih kosong`, "Isi di .env.local (lihat docs/TUTORIAL_KONEKSI_DATABASE.md bagian 4).");
  else if (/\[YOUR-PASSWORD\]|xxxxx|contoh\.go\.id|KATA_SANDI_DATABASE/i.test(v)) bad(`${k} masih berisi contoh dari .env.example`, "Ganti dengan nilai asli dari Supabase.");
  else ok(`${k} terisi`);
}
if (env.SIP_SECRET && env.SIP_SECRET.length < 32) (env.SIP_SECRET.length < 16 ? bad : warn)(`SIP_SECRET hanya ${env.SIP_SECRET.length} karakter`, "Gunakan minimal 32 karakter acak.");
if (env.ADMIN_EMAIL && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.ADMIN_EMAIL)) bad("ADMIN_EMAIL bukan format email yang valid");
if (env.SUPABASE_URL && !/^https?:\/\/[^\s/]+$/.test(env.SUPABASE_URL.replace(/\/$/, ""))) bad("SUPABASE_URL tidak valid", "Bentuknya https://xxxx.supabase.co (tanpa /rest/v1 atau tambahan lain).");
if (!env.NEXT_PUBLIC_APP_URL) warn("NEXT_PUBLIC_APP_URL kosong: link formulir memakai alamat browser admin (aman untuk uji lokal)");

step(3, "Koneksi database");
let client = null;
const url = env.DATABASE_URL;
if (!url || /\[YOUR-PASSWORD\]/.test(url)) bad("Dilewati karena DATABASE_URL belum benar");
else {
  let u = null;
  try { u = new URL(url); } catch { bad("DATABASE_URL tidak dapat dibaca", "Biasanya karena password mengandung karakter khusus (@ # / : ?). Ubah password menjadi huruf dan angka saja di Supabase → Project Settings → Database → Reset database password."); }
  if (u) {
    ok(`Alamat: ${u.hostname}:${u.port || 5432}, pengguna: ${decodeURIComponent(u.username)}`);
    if (/^db\.[a-z0-9]+\.supabase\.co$/.test(u.hostname)) warn("Ini koneksi *Direct* (hanya IPv6). Bila gagal tersambung, pakai *Session pooler* di tombol Connect.");
    if (u.port === "6543") ok("Mode Transaction pooler (cocok untuk Vercel/serverless)");
    try {
      client = new pg.Client({ connectionString: url, ssl: sslFor(url), connectionTimeoutMillis: 10000 });
      await timeout(client.connect(), 12000, "Koneksi database");
      const { rows } = await client.query("select current_database() as db, version() as v");
      ok(`Tersambung ke database "${rows[0].db}" (${rows[0].v.split(" ").slice(0, 2).join(" ")})`);
    } catch (e) {
      client = null; const m = String(e.message);
      if (/password authentication failed/i.test(m)) bad("Password database salah", "Periksa password di DATABASE_URL, atau reset di Supabase → Project Settings → Database.");
      else if (/ENOTFOUND|getaddrinfo/i.test(m)) bad("Alamat database tidak ditemukan", "Periksa penulisan host. Bila memakai host db.xxxx.supabase.co dan gagal, ganti ke Session pooler (IPv4).");
      else if (/ECONNREFUSED/i.test(m)) bad("Server database menolak koneksi", "Periksa port pada DATABASE_URL (Session pooler: 5432, Transaction pooler: 6543).");
      else if (/ETIMEDOUT|timeout|tidak ada balasan/i.test(m)) bad("Koneksi database kehabisan waktu", "Periksa internet/firewall. Bila memakai Direct connection, pindah ke Session pooler.");
      else if (/Tenant or user not found/i.test(m)) bad("Pengguna/proyek pada pooler tidak cocok", "Salin ulang connection string dari tombol Connect; bagian pengguna harus berbentuk postgres.xxxxxx.");
      else bad(`Gagal tersambung: ${m}`);
    }
  }
}

step(4, "Tabel dan data");
if (!client) bad("Dilewati karena database belum tersambung");
else {
  try {
    const must = ["schools", "school_year_data", "app_settings", "pendataan_forms", "pendataan_events"];
    const { rows } = await client.query("select table_name from information_schema.tables where table_schema='public'");
    const have = new Set(rows.map((r) => r.table_name));
    const missing = must.filter((t) => !have.has(t));
    if (missing.length) bad(`Tabel belum ada: ${missing.join(", ")}`, "Jalankan supabase/migrations/001_init.sql di Supabase → SQL Editor → New query → Run.");
    else {
      ok("Semua tabel yang dibutuhkan ada");
      const s = (await client.query("select count(*)::int n from schools")).rows[0].n;
      const y = (await client.query("select count(*)::int n from school_year_data")).rows[0].n;
      if (s === 0) bad("Tabel schools masih kosong", "Jalankan: npm run db:seed");
      else ok(`Data sekolah: ${s} satuan pendidikan, ${y} baris data tahun ajaran`);
      const f = (await client.query("select count(*)::int n from pendataan_forms")).rows[0].n;
      ok(`Formulir pendataan: ${f}`);
      const idx = (await client.query("select count(*)::int n from pg_indexes where schemaname='public' and indexname in ('idx_year_data_ta','idx_forms_status','idx_events_at')")).rows[0].n;
      if (idx < 3) warn("Indeks kinerja belum lengkap (opsional)", "Jalankan supabase/migrations/002_performance.sql agar halaman lebih cepat.");
      else ok("Indeks kinerja lengkap");
    }
  } catch (e) { bad(`Gagal membaca tabel: ${e.message}`); }
  await client.end().catch(() => undefined);
}

step(5, "Supabase Auth (login admin)");
const base = env.SUPABASE_URL?.replace(/\/$/, "");
if (!base || !env.SUPABASE_ANON_KEY) bad("Dilewati karena SUPABASE_URL / SUPABASE_ANON_KEY belum diisi");
else {
  try {
    const r = await timeout(fetch(`${base}/auth/v1/settings`, { headers: { apikey: env.SUPABASE_ANON_KEY } }), 10000, "Supabase Auth");
    if (r.ok) ok("Supabase Auth dapat dijangkau dan kunci anon diterima");
    else if (r.status === 401 || r.status === 403) bad("SUPABASE_ANON_KEY ditolak", "Salin ulang kunci anon/publishable dari Supabase → Project Settings → API Keys.");
    else bad(`Supabase Auth membalas status ${r.status}`, "Periksa SUPABASE_URL.");
  } catch (e) { bad(`Tidak dapat menghubungi Supabase Auth: ${e.message}`, "Periksa SUPABASE_URL dan koneksi internet."); }
  if (process.argv.includes("--login") && base && env.ADMIN_EMAIL) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes("Kata sandi")) process.stdout.write(s); else if (!/[\r\n]/.test(s)) process.stdout.write("*"); else process.stdout.write(s); };
    const pw = await new Promise((res) => rl.question(`  Kata sandi untuk ${env.ADMIN_EMAIL} (Kata sandi tidak disimpan): `, res));
    rl.close(); console.log("");
    try {
      const r = await timeout(fetch(`${base}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "Content-Type": "application/json", apikey: env.SUPABASE_ANON_KEY }, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: pw }) }), 10000, "Uji login");
      if (r.ok) ok(`Login ${env.ADMIN_EMAIL} berhasil`);
      else bad("Login ditolak", "Pastikan akun dibuat di Supabase → Authentication → Users dengan 'Auto Confirm User' tercentang, dan kata sandinya benar.");
    } catch (e) { bad(`Uji login gagal: ${e.message}`); }
  } else console.log("  (Untuk menguji login admin: npm run db:check -- --login)");
}

console.log("");
if (problems === 0) console.log(`${OK} Semua pemeriksaan lulus. Jalankan: npm run dev`);
else console.log(`${BAD} ${problems} masalah ditemukan. Perbaiki sesuai petunjuk (→) lalu jalankan npm run db:check lagi.`);
process.exit(problems === 0 ? 0 : 1);
