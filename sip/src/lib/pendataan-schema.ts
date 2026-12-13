import { z } from "zod";
import type { Jenjang } from "@/types";

/** Skema formulir pendataan. Dipakai di klien (validasi awal) dan server (validasi akhir sebelum disimpan). */

const num = z.number({ required_error: "Wajib diisi", invalid_type_error: "Harus berupa angka" }).int("Harus bilangan bulat").min(0, "Tidak boleh negatif").max(1_000_000, "Nilai terlalu besar");
const text = (min: number, max: number) => z.string({ required_error: "Wajib diisi" }).trim().min(min, min <= 1 ? "Wajib diisi" : `Minimal ${min} karakter`).max(max, `Maksimal ${max} karakter`);
const phone = z.string({ required_error: "Wajib diisi" }).trim().regex(/^[0-9+\-\s()]{6,20}$/, "Nomor tidak valid");
const cond = z.object({ baik: num, rusakRingan: num, rusakSedang: num, rusakBerat: num });

export const pendataanBase = z.object({
  identitas: z.object({
    npsn: z.string({ required_error: "Wajib diisi" }).trim().regex(/^\d{8}$/, "NPSN harus 8 digit angka"),
    alamat: text(5, 250), kelurahan: text(2, 80), kodePos: z.string({ required_error: "Wajib diisi" }).trim().regex(/^\d{5}$/, "Kode pos 5 digit"),
    telepon: phone, email: z.string({ required_error: "Wajib diisi" }).trim().email("Email tidak valid").max(120),
    kepalaSekolah: text(3, 100), tahunBerdiri: z.number({ required_error: "Wajib diisi", invalid_type_error: "Harus berupa angka" }).int().min(1800, "Tahun tidak valid").max(new Date().getFullYear(), "Tahun tidak valid"),
    akreditasi: z.enum(["A", "B", "C", "Belum"], { required_error: "Wajib dipilih", invalid_type_error: "Wajib dipilih" }),
    picNama: text(3, 100), picJabatan: text(2, 80), picKontak: phone,
    lat: z.number({ invalid_type_error: "Harus berupa angka" }).min(-0.085, "Di luar wilayah Pontianak").max(0.015, "Di luar wilayah Pontianak").optional(),
    lng: z.number({ invalid_type_error: "Harus berupa angka" }).min(109.27, "Di luar wilayah Pontianak").max(109.41, "Di luar wilayah Pontianak").optional(),
  }),
  pesertaDidik: z.object({
    baru: num, mutasi: num, putusSekolah: num, disabilitas: num,
    perKelas: z.array(z.object({ kelas: text(1, 30), laki: num, perempuan: num })).min(1, "Minimal satu kelas").max(20),
  }),
  guru: z.object({ pns: num, pppk: num, nonPns: num, sertifikasi: num, s1Keatas: num, tendik: num }),
  rombel: z.object({ jumlah: num }),
  sarana: z.object({
    ruangKelas: cond, perpustakaan: cond, laboratorium: cond, sanitasi: cond,
    mejaSiswa: num, kursiSiswa: num, komputer: num,
    listrik: z.boolean({ required_error: "Wajib dipilih", invalid_type_error: "Wajib dipilih" }), internet: z.boolean({ required_error: "Wajib dipilih", invalid_type_error: "Wajib dipilih" }),
  }),
  kebutuhan: z.object({
    guru: num, ruangKelas: num, rehabRuangKelas: num, mebeler: num, sanitasi: num,
    lainnya: z.string().trim().max(1000, "Maksimal 1000 karakter").optional().default(""),
    catatan: z.string().trim().max(1000, "Maksimal 1000 karakter").optional().default(""),
  }),
});

export const pendataanSchema = pendataanBase.superRefine((d, ctx) => {
  if ((d.identitas.lat === undefined) !== (d.identitas.lng === undefined)) ctx.addIssue({ code: "custom", path: [d.identitas.lat === undefined ? "identitas.lat" : "identitas.lng"], message: "Isi lintang dan bujur sekaligus" });
  const totalGuru = d.guru.pns + d.guru.pppk + d.guru.nonPns;
  if (d.guru.sertifikasi > totalGuru) ctx.addIssue({ code: "custom", path: ["guru", "sertifikasi"], message: "Melebihi jumlah guru" });
  if (d.guru.s1Keatas > totalGuru) ctx.addIssue({ code: "custom", path: ["guru", "s1Keatas"], message: "Melebihi jumlah guru" });
});

export type PendataanData = z.infer<typeof pendataanBase>;
export const SECTION_KEYS = ["identitas", "pesertaDidik", "guru", "rombel", "sarana", "kebutuhan"] as const;

export function kelasByJenjang(j: Jenjang): string[] {
  switch (j) {
    case "PAUD/TK": return ["KB", "TK A", "TK B"];
    case "SD/MI": return [1, 2, 3, 4, 5, 6].map((n) => `Kelas ${n}`);
    case "SMP/MTs": return [7, 8, 9].map((n) => `Kelas ${n}`);
    default: return ["Paket A", "Paket B", "Paket C"];
  }
}

export type Json = Record<string, unknown>;

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o !== null && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

export function setPath<T extends Json>(obj: T, path: string, value: unknown): T {
  const keys = path.split(".");
  const walk = (node: unknown, i: number): unknown => {
    const k = keys[i];
    const isArr = Array.isArray(node);
    const copy: Json | unknown[] = isArr ? [...(node as unknown[])] : { ...((node as Json) ?? {}) };
    const key = isArr ? Number(k) : k;
    const child = (copy as Json)[key as string];
    (copy as Json)[key as string] = i === keys.length - 1 ? value : walk(child ?? (/^\d+$/.test(keys[i + 1]) ? [] : {}), i + 1);
    return copy;
  };
  return walk(obj, 0) as T;
}

/** Membersihkan input: "" → undefined, NaN → undefined, membuang kunci tak dikenal di tingkat atas. */
export function cleanInput(raw: unknown): Json {
  const clean = (v: unknown): unknown => {
    if (typeof v === "string") { const t = v.trim(); return t === "" ? undefined : t; }
    if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
    if (Array.isArray(v)) return v.slice(0, 30).map(clean);
    if (v !== null && typeof v === "object") {
      return Object.fromEntries(Object.entries(v as Json).slice(0, 40).map(([k, x]) => [k, clean(x)]).filter(([, x]) => x !== undefined));
    }
    return typeof v === "boolean" ? v : undefined;
  };
  const src = (raw !== null && typeof raw === "object" ? raw : {}) as Json;
  return Object.fromEntries(SECTION_KEYS.filter((k) => k in src).map((k) => [k, clean(src[k])]).filter(([, v]) => v !== undefined));
}

const filled = (v: unknown): boolean => (typeof v === "string" ? v.trim() !== "" : typeof v === "number" ? Number.isFinite(v) : typeof v === "boolean");

export function requiredPaths(rows: number): string[] {
  const p: string[] = [];
  for (const k of ["npsn", "alamat", "kelurahan", "kodePos", "telepon", "email", "kepalaSekolah", "tahunBerdiri", "akreditasi", "picNama", "picJabatan", "picKontak"]) p.push(`identitas.${k}`);
  for (const k of ["baru", "mutasi", "putusSekolah", "disabilitas"]) p.push(`pesertaDidik.${k}`);
  for (let i = 0; i < rows; i++) p.push(`pesertaDidik.perKelas.${i}.laki`, `pesertaDidik.perKelas.${i}.perempuan`);
  for (const k of ["pns", "pppk", "nonPns", "sertifikasi", "s1Keatas", "tendik"]) p.push(`guru.${k}`);
  p.push("rombel.jumlah");
  for (const g of ["ruangKelas", "perpustakaan", "laboratorium", "sanitasi"]) for (const k of ["baik", "rusakRingan", "rusakSedang", "rusakBerat"]) p.push(`sarana.${g}.${k}`);
  for (const k of ["mejaSiswa", "kursiSiswa", "komputer", "listrik", "internet"]) p.push(`sarana.${k}`);
  for (const k of ["guru", "ruangKelas", "rehabRuangKelas", "mebeler", "sanitasi"]) p.push(`kebutuhan.${k}`);
  return p;
}

/** Persentase kolom wajib yang sudah terisi (0–100). Identik di klien dan server. */
export function computeProgress(data: unknown, jenjang: Jenjang): number {
  const rowsInData = getPath(data, "pesertaDidik.perKelas");
  const rows = Array.isArray(rowsInData) && rowsInData.length > 0 ? rowsInData.length : kelasByJenjang(jenjang).length;
  const paths = requiredPaths(rows);
  return Math.round((paths.filter((p) => filled(getPath(data, p))).length / paths.length) * 100);
}

export const sumCond = (c: unknown): number => ["baik", "rusakRingan", "rusakSedang", "rusakBerat"].reduce((a, k) => a + (Number(getPath(c, k)) || 0), 0);
