import type { NavGroup } from "@/types";

/** Nama ikon dipetakan ke komponen lucide-react di components/layout/nav-icons.ts */
export const navGroups: NavGroup[] = [
  {
    label: "Utama",
    items: [{ title: "Dashboard", href: "/dashboard", icon: "dashboard" }],
  },
  {
    label: "Data Pendidikan",
    items: [
      { title: "Data Sekolah", href: "/sekolah", icon: "school" },
      { title: "Pendataan Sekolah", href: "/pendataan", icon: "clipboardCheck" },
      {
        title: "Peserta & Tenaga",
        href: "/peserta-didik",
        icon: "users",
        children: [
          { title: "Peserta Didik", href: "/peserta-didik", icon: "graduation" },
          { title: "Tenaga Pendidik", href: "/tenaga-pendidik", icon: "teacher" },
        ],
      },
    ],
  },
  {
    label: "Analisis",
    items: [
      { title: "Rekapitulasi", href: "/rekapitulasi", icon: "table" },
      { title: "Analisis & Statistik", href: "/analisis", icon: "chart" },
      { title: "Peta Persebaran", href: "/peta", icon: "map" },
    ],
  },
  {
    label: "Laporan & Pengaturan",
    items: [
      { title: "Laporan & Dokumen", href: "/laporan", icon: "file" },
      { title: "Pengaturan", href: "/pengaturan", icon: "settings" },
    ],
  },
];

/** Metadata halaman untuk breadcrumb, judul, dan placeholder fase. */
export const pageMeta: Record<string, { title: string; modul: string; fase: number; description: string }> = {
  "/dashboard": { title: "Dashboard", modul: "Modul 01", fase: 1, description: "Ringkasan kondisi pendidikan Kota Pontianak." },
  "/sekolah": { title: "Data Sekolah", modul: "Modul 02", fase: 1, description: "Pengelolaan data satuan pendidikan." },
  "/pendataan": { title: "Pendataan Sekolah", modul: "Fitur Tambahan", fase: 4, description: "Formulir pendataan sekolah melalui link unik tanpa login." },
  "/peserta-didik": { title: "Peserta Didik", modul: "Modul 03", fase: 1, description: "Rekapitulasi dan statistik peserta didik." },
  "/tenaga-pendidik": { title: "Tenaga Pendidik", modul: "Modul 04", fase: 1, description: "Guru, tenaga kependidikan, dan rasio siswa:guru." },
  "/rekapitulasi": { title: "Rekapitulasi Pendidikan", modul: "Modul 05", fase: 2, description: "Rekap data per wilayah, jenjang, dan tahun ajaran." },
  "/analisis": { title: "Analisis & Statistik", modul: "Modul 06", fase: 2, description: "Delapan analisis berbasis data aktual." },
  "/peta": { title: "Peta Persebaran Sekolah", modul: "Modul 07", fase: 2, description: "Sebaran satuan pendidikan di Kota Pontianak." },
  "/laporan": { title: "Laporan & Dokumen", modul: "Modul 12", fase: 4, description: "Pembuatan laporan resmi." },
  "/pengaturan": { title: "Pengaturan & Profil", modul: "Modul 15", fase: 4, description: "Preferensi, ambang rasio, dan reset data demo." },
};
