import { z } from "zod";
import { BENTUK_TO_JENJANG } from "@/lib/constants";
import { DEFAULT_SETTINGS } from "@/lib/default-settings";
import { schoolPayloadSchema, settingsSchema } from "@/lib/schemas";
import type { AppSettings, Bootstrap, School, SchoolFacilities, SessionUser, YearData } from "@/types";
import { query } from "./db";
import { ApiError } from "./http";

const emptyCond = () => ({ baik: 0, rusakRingan: 0, rusakSedang: 0, rusakBerat: 0, rusakTotal: 0, jumlah: 0 });
export const EMPTY_FASILITAS = (): SchoolFacilities => ({
  ruangKelas: null, perpustakaan: null, detail: {}, laboratorium: emptyCond(), sanitasi: emptyCond(), ruangKantor: emptyCond(),
  labBahasa: null, meja: 0, kursi: 0, papanTulis: 0, komputer: 0,
});

function parseOrThrow<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) throw new ApiError(422, "Data tidak valid.", r.error.issues.slice(0, 30).map((i) => ({ path: i.path.join("."), message: i.message })));
  return r.data;
}

const uniqueNpsn = (e: unknown): never => {
  if ((e as { code?: string }).code === "23505") throw new ApiError(409, "NPSN sudah terdaftar pada sekolah lain.");
  throw e;
};

/* ---------- Pengaturan ---------- */
export async function getSettings(): Promise<AppSettings> {
  const rows = await query<{ data: Partial<AppSettings> }>("select data from app_settings where id = 1");
  if (rows.length === 0) {
    await query("insert into app_settings (id, data) values (1, $1) on conflict (id) do nothing", [JSON.stringify(DEFAULT_SETTINGS)]);
    return DEFAULT_SETTINGS;
  }
  const d = rows[0].data;
  return { ...DEFAULT_SETTINGS, ...d, ambangRasio: { ...DEFAULT_SETTINGS.ambangRasio, ...d.ambangRasio }, instansi: { ...DEFAULT_SETTINGS.instansi, ...d.instansi } };
}

export async function updateSettings(raw: unknown): Promise<void> {
  const s = parseOrThrow(settingsSchema, raw);
  await query("insert into app_settings (id, data) values (1, $1) on conflict (id) do update set data = excluded.data", [JSON.stringify(s)]);
  invalidateBootstrap();
}

/* ---------- Muat data awal ---------- */
// Daftar hanya membawa ringkasan fasilitas (dihitung di database); rincian lengkap dimuat saat halaman detail dibuka.
const FAS_KEYS = ["laboratorium", "sanitasi", "ruangKantor", "ruangKelas", "perpustakaan"];
const fasSum = (fields: string[]) => FAS_KEYS.flatMap((k) => fields.map((f) => `coalesce((fasilitas->'${k}'->>'${f}')::int,0)`)).join("+");
const FAS_SQL = `jsonb_build_object('jumlah', ${fasSum(["jumlah"])}, 'baik', ${fasSum(["baik"])}, 'rusak', ${fasSum(["rusakRingan", "rusakSedang", "rusakBerat", "rusakTotal"])},
  'adaRuangKelas', coalesce(jsonb_typeof(fasilitas->'ruangKelas') = 'object', false), 'kursi', coalesce((fasilitas->>'kursi')::int,0))`;
const SCHOOL_SQL = `select id, npsn, nama, bentuk, jenjang, status, alamat, kecamatan, kelurahan, kode_pos as "kodePos", lat, lng,
  coalesce(kepala_sekolah,'') as "kepalaSekolah", akreditasi, tmt_akreditasi as "tmtAkreditasi", tahun_berdiri as "tahunBerdiri", telepon, email,
  ${FAS_SQL} as "fasilitasRingkas", pendataan_disetujui as "pendataanDisetujui" from schools order by nama`;

const YEAR_SQL = `select school_id as "sekolahId", tahun_ajaran as "tahunAjaran", per_kelas as "perKelas", jumlah_rombel as "jumlahRombel", guru,
  guru_asn as "guruASN", guru_non_asn as "guruNonASN", sertifikasi, tendik, peserta_didik_baru as "pesertaDidikBaru", lulus, mutasi,
  putus_sekolah as "putusSekolah", mengulang, disabilitas, sumber from school_year_data`;

type SchoolRow = Omit<School, "jumlahRombel" | "jumlahSiswa" | "jumlahGuru" | "jumlahTendik" | "pendataanDisetujui"> & { pendataanDisetujui: Date | null };

let cache: { at: number; body: string } | null = null;
const CACHE_MS = 15_000;

/** Dipanggil setiap kali data sekolah/pengaturan berubah agar tampilan berikutnya langsung memuat data terbaru. */
export function invalidateBootstrap(): void { cache = null; }

/**
 * Data awal dalam bentuk JSON (tanpa pengguna). Disimpan sebentar di memori server sehingga
 * pembukaan halaman berulang tidak perlu kembali ke database; opsi fresh melewati cache.
 */
export async function bootstrapBody(fresh = false): Promise<string> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.body;
  const { user: _omit, ...data } = await bootstrap({ id: "", email: "", role: "Admin SIP" });
  void _omit;
  const body = JSON.stringify(data);
  cache = { at: Date.now(), body };
  return body;
}

export async function bootstrap(user: SessionUser): Promise<Bootstrap> {
  const [settings, schoolRows, yearData] = await Promise.all([getSettings(), query<SchoolRow>(SCHOOL_SQL), query<YearData>(YEAR_SQL)]);
  const active = new Map(yearData.filter((y) => y.tahunAjaran === settings.tahunAjaranAktif).map((y) => [y.sekolahId, y]));
  const schools: School[] = schoolRows.map((r) => {
    const y = active.get(r.id);
    return {
      ...r,
      pendataanDisetujui: r.pendataanDisetujui ? new Date(r.pendataanDisetujui).toISOString() : null,
      jumlahRombel: y?.jumlahRombel ?? 0, jumlahGuru: y?.guru ?? 0, jumlahTendik: y?.tendik ?? 0,
      jumlahSiswa: y ? y.perKelas.reduce((a, k) => a + k.laki + k.perempuan, 0) : 0,
    };
  });
  const years = [...new Set([...yearData.map((y) => y.tahunAjaran), settings.tahunAjaranAktif])].sort();
  return { schools, yearData, settings, tahunAjaran: years, user };
}

export async function schoolFacilities(id: string): Promise<SchoolFacilities> {
  const r = await query<{ fasilitas: Partial<SchoolFacilities> | null }>("select fasilitas from schools where id = $1", [id]);
  if (r.length === 0) throw new ApiError(404, "Data sekolah tidak ditemukan.");
  return { ...EMPTY_FASILITAS(), ...(r[0].fasilitas ?? {}) };
}

/* ---------- Sekolah ---------- */
const schoolValues = (p: z.infer<typeof schoolPayloadSchema>) => [p.npsn, p.nama, p.bentuk, BENTUK_TO_JENJANG[p.bentuk], p.status, p.alamat, p.kecamatan, p.kelurahan, p.kodePos, p.lat, p.lng, p.kepalaSekolah, p.akreditasi, p.tahunBerdiri, p.telepon, p.email];

export async function createSchool(raw: unknown): Promise<void> {
  const p = parseOrThrow(schoolPayloadSchema, raw);
  await query(`insert into schools (npsn, nama, bentuk, jenjang, status, alamat, kecamatan, kelurahan, kode_pos, lat, lng, kepala_sekolah, akreditasi, tahun_berdiri, telepon, email, fasilitas)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`, [...schoolValues(p), JSON.stringify(EMPTY_FASILITAS())]).catch(uniqueNpsn);
  invalidateBootstrap();
}

export async function updateSchool(id: string, raw: unknown): Promise<void> {
  const p = parseOrThrow(schoolPayloadSchema, raw);
  const r = await query(`update schools set npsn=$1, nama=$2, bentuk=$3, jenjang=$4, status=$5, alamat=$6, kecamatan=$7, kelurahan=$8, kode_pos=$9, lat=$10, lng=$11,
    kepala_sekolah=$12, akreditasi=$13, tahun_berdiri=$14, telepon=$15, email=$16, updated_at=now() where id=$17 returning id`, [...schoolValues(p), id]).catch(uniqueNpsn);
  if (r.length === 0) throw new ApiError(404, "Data sekolah tidak ditemukan.");
  invalidateBootstrap();
}

export async function deleteSchool(id: string): Promise<void> {
  const r = await query("delete from schools where id = $1 returning id", [id]);
  if (r.length === 0) throw new ApiError(404, "Data sekolah tidak ditemukan.");
  invalidateBootstrap();
}
