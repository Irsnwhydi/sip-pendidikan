// Memasukkan data asli Dapodik (supabase/seed/dapodik.json) ke database.
// Pakai: npm run db:seed          (hanya jika tabel schools masih kosong)
//        npm run db:seed -- --force   (menghapus data sekolah lalu mengisi ulang)
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { loadEnv, sslFor } from "./env.mjs";

loadEnv();
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL belum diisi (.env.local). Lihat docs/PANDUAN_SUPABASE.md"); process.exit(1); }
const TA = process.env.SEED_TAHUN_AJARAN || "2025/2026";
const force = process.argv.includes("--force");

const dir = path.dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(path.join(dir, "../supabase/seed/dapodik.json"), "utf8"));

const JENJANG = { KB: "PAUD/TK", TPA: "PAUD/TK", SPS: "PAUD/TK", TK: "PAUD/TK", SD: "SD/MI", SMP: "SMP/MTs", PKBM: "PKBM", SKB: "PKBM" };
const KELAS = { TKA: "TK A", TKB: "TK B", KB: "KB", TPA: "TPA", SPS: "SPS", "PAKET A": "Paket A", "PAKET B": "Paket B", "PAKET C": "Paket C" };
const kelas = (g) => KELAS[g] ?? `Kelas ${g.replace("T", "")}`;
const cond = (v) => ({ baik: v[0], rusakRingan: v[1], rusakSedang: v[2], rusakBerat: v[3], rusakTotal: v[4], jumlah: v[5] });
const empty = () => ({ baik: 0, rusakRingan: 0, rusakSedang: 0, rusakBerat: 0, rusakTotal: 0, jumlah: 0 });
const sum = (list) => list.reduce((a, c) => { if (!c) return a; for (const k of Object.keys(a)) a[k] += c[k]; return a; }, empty());

function fasilitas(r) {
  const d = Object.fromEntries(Object.entries(r.fas).map(([k, v]) => [k, cond(v)]));
  return {
    ruangKelas: null, perpustakaan: null, detail: d,
    laboratorium: sum([d.labIPA, d.labFisika, d.labBiologi]), sanitasi: sum([d.wcGuruL, d.wcGuruP, d.wcSiswaL, d.wcSiswaP]),
    ruangKantor: sum([d.ruangKepsek, d.ruangGuru, d.ruangTU]), labBahasa: r.labBahasa,
    meja: r.meja, kursi: r.kursi, papanTulis: r.papan, komputer: r.komputer,
  };
}

const client = new pg.Client({ connectionString: url, ssl: sslFor(url) });
await client.connect();
try {
  const { rows: [{ count }] } = await client.query("select count(*)::int as count from public.schools");
  if (count > 0 && !force) { console.log(`Tabel schools sudah berisi ${count} baris. Gunakan --force untuk mengisi ulang.`); process.exit(0); }
  await client.query("begin");
  if (force) await client.query("truncate public.schools cascade");
  let n = 0;
  for (const r of rows) {
    const akr = ["A", "B", "C"].includes(r.akred) ? r.akred : "Belum";
    const tmt = akr !== "Belum" && /^\d{4}-\d{2}-\d{2}$/.test(r.tmtAkred || "") && Number(r.tmtAkred.slice(0, 4)) >= 1990 ? r.tmtAkred : null;
    const { rows: [s] } = await client.query(
      `insert into public.schools (nama, bentuk, jenjang, status, alamat, kecamatan, kepala_sekolah, akreditasi, tmt_akreditasi, fasilitas)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
      [r.nama, r.bentuk, JENJANG[r.bentuk], r.status, r.alamat, r.kec, r.kepsek || null, akr, tmt, JSON.stringify(fasilitas(r))]);
    const perKelas = Object.entries(r.grades).map(([g, [l, p]]) => ({ kelas: kelas(g), laki: l, perempuan: p }));
    await client.query(
      `insert into public.school_year_data (school_id, tahun_ajaran, per_kelas, jumlah_rombel, guru, tendik, peserta_didik_baru, lulus, mutasi, putus_sekolah, mengulang, sumber)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'dapodik')`,
      [s.id, TA, JSON.stringify(perKelas), r.rombel, r.guru, r.tendik, r.pdBaru, r.lulus, r.mutasi, r.putus, r.mengulang]);
    n++;
  }
  await client.query("commit");
  console.log(`Selesai: ${n} satuan pendidikan dimuat untuk tahun ajaran ${TA}.`);
} catch (e) {
  await client.query("rollback").catch(() => undefined);
  console.error("Seed gagal:", e.message); process.exitCode = 1;
} finally { await client.end(); }
