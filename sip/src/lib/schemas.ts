import { z } from "zod";
import { BENTUK_TO_JENJANG, KECAMATAN_LIST, PONTIANAK_BOUNDS } from "@/lib/constants";
import type { BentukPendidikan } from "@/types";

export const BENTUK_LIST = Object.keys(BENTUK_TO_JENJANG) as BentukPendidikan[];
const currentYear = () => new Date().getFullYear();

/** Form Data Sekolah memakai string agar kolom opsional (NPSN, koordinat, dll.) boleh kosong. */
export const schoolFormSchema = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter").max(150),
  bentuk: z.enum(BENTUK_LIST as [BentukPendidikan, ...BentukPendidikan[]]),
  status: z.enum(["Negeri", "Swasta"]),
  alamat: z.string().trim().min(5, "Alamat wajib diisi").max(250),
  kecamatan: z.enum(KECAMATAN_LIST as [string, ...string[]]),
  npsn: z.string().trim().refine((v) => v === "" || /^\d{8}$/.test(v), "NPSN harus 8 digit angka"),
  kelurahan: z.string().trim().max(80),
  kodePos: z.string().trim().refine((v) => v === "" || /^\d{5}$/.test(v), "Kode pos 5 digit"),
  lat: z.string().trim(),
  lng: z.string().trim(),
  kepalaSekolah: z.string().trim().max(100),
  akreditasi: z.enum(["A", "B", "C", "Belum"]),
  tahunBerdiri: z.string().trim().refine((v) => v === "" || (/^\d{4}$/.test(v) && Number(v) >= 1800 && Number(v) <= currentYear()), "Tahun tidak valid"),
  telepon: z.string().trim().refine((v) => v === "" || /^[0-9+\-\s()]{6,20}$/.test(v), "Nomor tidak valid"),
  email: z.string().trim().refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email tidak valid"),
}).superRefine((v, ctx) => {
  const b = PONTIANAK_BOUNDS;
  if (v.lat === "" && v.lng === "") return;
  const lat = Number(v.lat), lng = Number(v.lng);
  if (v.lat === "" || !Number.isFinite(lat) || lat < b.latMin || lat > b.latMax) ctx.addIssue({ code: "custom", path: ["lat"], message: "Lintang di luar wilayah Pontianak" });
  if (v.lng === "" || !Number.isFinite(lng) || lng < b.lngMin || lng > b.lngMax) ctx.addIssue({ code: "custom", path: ["lng"], message: "Bujur di luar wilayah Pontianak" });
});
export type SchoolFormValues = z.infer<typeof schoolFormSchema>;

const nul = (s: string) => (s === "" ? null : s);

export function toSchoolPayload(v: SchoolFormValues) {
  return {
    nama: v.nama, bentuk: v.bentuk, status: v.status, alamat: v.alamat, kecamatan: v.kecamatan,
    npsn: nul(v.npsn), kelurahan: nul(v.kelurahan), kodePos: nul(v.kodePos),
    lat: v.lat === "" ? null : Number(v.lat), lng: v.lng === "" ? null : Number(v.lng),
    kepalaSekolah: nul(v.kepalaSekolah), akreditasi: v.akreditasi,
    tahunBerdiri: v.tahunBerdiri === "" ? null : Number(v.tahunBerdiri), telepon: nul(v.telepon), email: nul(v.email),
  };
}
export type SchoolPayload = ReturnType<typeof toSchoolPayload>;

/** Validasi sisi server untuk payload sekolah. */
export const schoolPayloadSchema = z.object({
  nama: z.string().trim().min(3).max(150),
  bentuk: z.enum(BENTUK_LIST as [BentukPendidikan, ...BentukPendidikan[]]),
  status: z.enum(["Negeri", "Swasta"]),
  alamat: z.string().trim().min(5).max(250),
  kecamatan: z.enum(KECAMATAN_LIST as [string, ...string[]]),
  npsn: z.string().regex(/^\d{8}$/).nullable(),
  kelurahan: z.string().trim().max(80).nullable(),
  kodePos: z.string().regex(/^\d{5}$/).nullable(),
  lat: z.number().min(PONTIANAK_BOUNDS.latMin).max(PONTIANAK_BOUNDS.latMax).nullable(),
  lng: z.number().min(PONTIANAK_BOUNDS.lngMin).max(PONTIANAK_BOUNDS.lngMax).nullable(),
  kepalaSekolah: z.string().trim().max(100).nullable(),
  akreditasi: z.enum(["A", "B", "C", "Belum"]),
  tahunBerdiri: z.number().int().min(1800).max(currentYear()).nullable(),
  telepon: z.string().trim().max(20).nullable(),
  email: z.string().trim().email().max(120).nullable(),
}).refine((v) => (v.lat === null) === (v.lng === null), { message: "Koordinat harus lengkap (lintang dan bujur)" });

const ratio = z.number().min(1).max(100);
export const settingsSchema = z.object({
  tahunAjaranAktif: z.string().regex(/^\d{4}\/\d{4}$/, "Format 2025/2026"),
  sidebarDefaultCollapsed: z.boolean(),
  ambangRasio: z.object({ "PAUD/TK": ratio, "SD/MI": ratio, "SMP/MTs": ratio, PKBM: ratio }),
  instansi: z.object({
    nama: z.string().trim().max(150), alamat: z.string().trim().max(250), telepon: z.string().trim().max(30),
    email: z.string().trim().max(120), kepalaDinas: z.string().trim().max(120), nip: z.string().trim().max(30), kodeSurat: z.string().trim().max(60),
  }),
});
