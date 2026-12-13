# SIP Pendidikan Kota Pontianak

Sistem Informasi Perencanaan Pendidikan untuk Dinas Pendidikan dan Kebudayaan Kota Pontianak. Data nyata (Dapodik) tersimpan di **Supabase (PostgreSQL)**; login Admin SIP memakai **Supabase Auth**; sekolah mengisi data lewat **link formulir** tanpa akun.

## Mulai cepat
1. Ikuti **[docs/TUTORIAL_KONEKSI_DATABASE.md](docs/TUTORIAL_KONEKSI_DATABASE.md)** (buat proyek Supabase, jalankan SQL, buat admin, isi `.env.local`). Ringkasan lengkap: [docs/PANDUAN_SUPABASE.md](docs/PANDUAN_SUPABASE.md).
2. ```
   npm install
   npm run db:check    # periksa koneksi, tabel, dan login (memberi petunjuk perbaikan)
   npm run db:seed     # memuat 553 sekolah Dapodik ke Supabase
   npm run serve       # build + jalankan versi cepat: http://localhost:3000
   # npm run dev       # hanya untuk mengembangkan kode; jauh lebih lambat
   ```
Persyaratan: Node.js 20+.

## Menu
Dashboard · Data Sekolah (CRUD, detail, peta mini) · **Pendataan Sekolah** · Peserta Didik · Tenaga Pendidik · Rekapitulasi · Analisis & Statistik · Peta Persebaran · Laporan & Dokumen · Pengaturan.

## Pendataan sekolah (link formulir)
Admin memilih sekolah → **Buat & Kirim Formulir** → link unik berbatas waktu dikirim via WhatsApp/email atau disalin. Sekolah mengisi tanpa login (draft otomatis, progres), lalu **Kirim Data**. Admin memantau status (Belum Dikirim → Menunggu Pengisian → Sedang Diisi → Sudah Dikirim → Menunggu Verifikasi → Perlu Perbaikan / Disetujui), memverifikasi atau meminta perbaikan (link sama dipakai lagi). Data yang disetujui langsung memperbarui database sehingga dashboard, rekapitulasi, analisis, peta, dan laporan ikut berubah. Tombol WhatsApp/email membuka aplikasi terkait dengan pesan terisi dan mencatat pengiriman; pengiriman otomatis tanpa klik memerlukan layanan WhatsApp Business API/SMTP.

## Struktur
`src/app` rute dan API · `src/server` akses Postgres, auth, logika pendataan · `src/services` (klien → API) · `src/lib` analitik, laporan, skema validasi · `supabase/migrations` skema SQL · `supabase/seed` data Dapodik · `scripts` seed, buat admin, konversi xlsx · `docs/`.

## Dokumen
`docs/PANDUAN_SUPABASE.md` · `docs/ASSUMPTIONS.md` (sumber data dan asumsi) · `docs/DESIGN_TOKENS.md` (palet dari logo).

## Kinerja dan ketahanan
- Data awal dimuat sekali (tanpa polling), dengan ETag; ringkasan fasilitas dihitung di database dan rincian dimuat saat dibutuhkan.
- Formulir sekolah: simpan draft berurutan dengan percobaan ulang otomatis, cadangan isian di perangkat, penjaga klik ganda, dan pengiriman idempoten di server (tidak ada data ganda meski klik berulang, respons hilang, atau permintaan bersamaan).
- Login: satu klik, satu permintaan ke Supabase Auth, tombol terkunci selama proses.
- Untuk instalasi yang sudah berjalan, jalankan `supabase/migrations/002_performance.sql` (hanya menambah indeks, tidak mengubah data).
