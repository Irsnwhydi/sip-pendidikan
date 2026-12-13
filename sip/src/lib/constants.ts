import type { BentukPendidikan, Jenjang, Kecamatan } from "@/types";

/** Jenjang kewenangan Dinas Kota. Ubah di sini untuk menyesuaikan (SMA/SMK kewenangan provinsi). */
export const JENJANG_LIST: Jenjang[] = ["PAUD/TK", "SD/MI", "SMP/MTs", "PKBM"];

/** Pemetaan bentuk pendidikan (Dapodik) ke jenjang. SKB (nonformal) digabung ke PKBM. */
export const BENTUK_TO_JENJANG: Record<BentukPendidikan, Jenjang> = {
  KB: "PAUD/TK",
  TPA: "PAUD/TK",
  SPS: "PAUD/TK",
  TK: "PAUD/TK",
  SD: "SD/MI",
  SMP: "SMP/MTs",
  PKBM: "PKBM",
  SKB: "PKBM",
};

export const KECAMATAN_LIST: Kecamatan[] = [
  "Pontianak Barat",
  "Pontianak Kota",
  "Pontianak Selatan",
  "Pontianak Tenggara",
  "Pontianak Timur",
  "Pontianak Utara",
];

export const STATUS_SEKOLAH_LIST = ["Negeri", "Swasta"] as const;
export const AKREDITASI_LIST = ["A", "B", "C", "Belum"] as const;

/** Tahun ajaran awal bila pengaturan belum tersimpan. */
export const TAHUN_AJARAN_DEFAULT = "2025/2026";

/** Ambang rasio siswa:guru (maksimum siswa per guru). Asumsi default, dapat diubah di Pengaturan. */
export const DEFAULT_RASIO_AMBANG: Record<Jenjang, number> = {
  "PAUD/TK": 15,
  "SD/MI": 20,
  "SMP/MTs": 20,
  PKBM: 20,
};

/** Batas wilayah Kota Pontianak (perkiraan kasar) untuk validasi koordinat dan maxBounds peta. */
export const PONTIANAK_BOUNDS = { latMin: -0.085, latMax: 0.015, lngMin: 109.27, lngMax: 109.41 } as const;
export const PONTIANAK_CENTER: [number, number] = [-0.0263, 109.3425];


export const FASILITAS_LABEL = {
  ruangKelas: "Ruang Kelas",
  perpustakaan: "Perpustakaan",
  laboratorium: "Laboratorium",
  sanitasi: "Sanitasi",
} as const;

export const STORAGE_KEYS = { ui: "sip-ui" } as const;

