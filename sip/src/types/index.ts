/** Tipe data inti. Dirancang selaras dengan rencana skema tabel Supabase (lihat docs/SUPABASE_MIGRATION.md). */

export type Jenjang = "PAUD/TK" | "SD/MI" | "SMP/MTs" | "PKBM";
export type BentukPendidikan = "KB" | "TPA" | "SPS" | "TK" | "SD" | "SMP" | "PKBM" | "SKB";
export type StatusSekolah = "Negeri" | "Swasta";
export type Akreditasi = "A" | "B" | "C" | "Belum";
export type Kecamatan =
  | "Pontianak Barat"
  | "Pontianak Kota"
  | "Pontianak Selatan"
  | "Pontianak Tenggara"
  | "Pontianak Timur"
  | "Pontianak Utara";

/** Kondisi satu jenis fasilitas (jumlah unit per kondisi). */
export interface FacilityCondition {
  baik: number;
  rusakRingan: number;
  rusakSedang: number;
  rusakBerat: number;
  rusakTotal: number;
  jumlah: number;
}

export type FacilityKey =
  | "ruangKepsek" | "ruangGuru" | "ruangTU"
  | "wcGuruL" | "wcGuruP" | "wcSiswaL" | "wcSiswaP"
  | "labIPA" | "labFisika" | "labBiologi";

export interface SchoolFacilities {
  /** null = tidak tersedia pada sumber data (mis. ruang kelas & perpustakaan belum ada pada berkas yang diunggah). */
  ruangKelas: FacilityCondition | null;
  perpustakaan: FacilityCondition | null;
  /** Rincian per jenis fasilitas dari rekap Dapodik; kunci yang tidak ada = tidak dilaporkan. */
  detail: Partial<Record<FacilityKey, FacilityCondition>>;
  laboratorium: FacilityCondition;
  sanitasi: FacilityCondition;
  ruangKantor: FacilityCondition;
  labBahasa: number | null;
  meja: number;
  kursi: number;
  papanTulis: number;
  komputer: number;
}

export interface School {
  id: string;
  /** Null bila belum tersedia pada data Dapodik; dilengkapi sekolah melalui Pendataan Sekolah. */
  npsn: string | null;
  nama: string;
  jenjang: Jenjang;
  bentuk: BentukPendidikan;
  status: StatusSekolah;
  alamat: string;
  kecamatan: Kecamatan;
  kelurahan: string | null;
  kodePos: string | null;
  lat: number | null;
  lng: number | null;
  /** Angka tahun ajaran aktif (dari school_year_data). */
  jumlahRombel: number;
  jumlahSiswa: number;
  jumlahGuru: number;
  jumlahTendik: number;
  tahunBerdiri: number | null;
  akreditasi: Akreditasi;
  tmtAkreditasi: string | null;
  kepalaSekolah: string;
  telepon: string | null;
  email: string | null;
  /** Ringkasan fasilitas (lab, sanitasi, kantor, ruang kelas, perpustakaan). Rincian lengkap dimuat saat halaman detail dibuka. */
  fasilitasRingkas: { jumlah: number; baik: number; rusak: number; adaRuangKelas: boolean; kursi: number };
  pendataanDisetujui: string | null;
}

/** Data satu sekolah pada satu tahun ajaran (tabel school_year_data). */
export interface YearData {
  sekolahId: string;
  tahunAjaran: string;
  perKelas: { kelas: string; laki: number; perempuan: number }[];
  jumlahRombel: number;
  guru: number;
  guruASN: number | null;
  guruNonASN: number | null;
  sertifikasi: number | null;
  tendik: number;
  pesertaDidikBaru: number | null;
  lulus: number | null;
  mutasi: number | null;
  putusSekolah: number | null;
  mengulang: number | null;
  disabilitas: number | null;
  sumber: "dapodik" | "pendataan";
}

export type UserRole = "Admin SIP";

export interface AppSettings {
  tahunAjaranAktif: string;
  sidebarDefaultCollapsed: boolean;
  /** Ambang rasio siswa:guru per jenjang (maks. siswa per guru). */
  ambangRasio: Record<Jenjang, number>;
  /** Identitas instansi untuk kop dan tanda tangan laporan. */
  instansi: { nama: string; alamat: string; telepon: string; email: string; kepalaDinas: string; nip: string; kodeSurat: string };
}

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface NavItem {
  title: string;
  href: string;
  icon: string;
  children?: NavItem[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Seluruh data yang dimuat klien dari server (GET /api/data). */
export interface Bootstrap {
  schools: School[];
  yearData: YearData[];
  settings: AppSettings;
  tahunAjaran: string[];
  user: SessionUser;
}
