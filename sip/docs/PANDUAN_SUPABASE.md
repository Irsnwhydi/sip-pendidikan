# Panduan Menggunakan Supabase untuk SIP Pendidikan Kota Pontianak

Seluruh data aplikasi (sekolah, data tahunan, program, anggaran, monitoring, notifikasi, log, pengaturan, dan formulir pendataan) disimpan di **Supabase (PostgreSQL)**. Login Admin SIP memakai **Supabase Auth**. Aplikasi mengakses database dari sisi server (koneksi langsung), sehingga kunci database tidak pernah dikirim ke browser.

## 1. Buat proyek Supabase
1. Daftar/masuk di https://supabase.com lalu **New project**.
2. Isi nama (mis. `sip-pendidikan`), **Database Password** (simpan, dipakai di langkah 4), dan region terdekat (mis. *Southeast Asia (Singapore)*).
3. Tunggu proyek selesai dibuat (sekitar 2 menit).

## 2. Buat tabel (jalankan skema)
1. Menu **SQL Editor** → **New query**.
2. Buka berkas `supabase/migrations/001_init.sql` dari proyek ini, salin seluruh isinya, tempel, klik **Run**.
3. Menu **Table Editor** sekarang menampilkan 10 tabel (`schools`, `school_year_data`, `programs`, `budgets`, `monitoring_records`, `notifications`, `activity_logs`, `app_settings`, `pendataan_forms`, `pendataan_events`).

> Keamanan: skema mengaktifkan Row Level Security tanpa kebijakan. API publik Supabase (anon key) tidak dapat membaca/menulis tabel ini; hanya server aplikasi yang bisa.

> **Sudah memakai versi sebelumnya?** Jalankan juga `supabase/migrations/002_performance.sql` di SQL Editor (menambah indeks; aman, tidak mengubah data). Tabel `programs`, `budgets`, `monitoring_records`, `notifications`, dan `activity_logs` tidak lagi dipakai aplikasi tetapi **dibiarkan agar data lama tidak hilang**. Menghapusnya bersifat opsional: lihat `supabase/optional/drop_unused_tables.sql`.

## 3. Buat akun Admin SIP
Cara A (Dashboard): **Authentication → Users → Add user → Create new user**. Isi email dan kata sandi kuat, centang **Auto Confirm User**.

Cara B (skrip, setelah langkah 4): `npm run admin:create -- email@dinas.go.id KataSandiKuat123`

Email ini yang harus Anda isi sebagai `ADMIN_EMAIL`. Hanya email tersebut yang dapat masuk, meskipun ada akun lain di Supabase Auth.

## 4. Isi file `.env.local`
Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel | Sumber di Supabase |
|---|---|
| `DATABASE_URL` | **Project Settings → Database → Connection string → URI**. Ganti `[YOUR-PASSWORD]` dengan Database Password. Komputer/VPS: gunakan *Session pooler* (port 5432). Hosting serverless (Vercel): gunakan *Transaction pooler* (port 6543). |
| `SUPABASE_URL` | **Project Settings → API → Project URL** |
| `SUPABASE_ANON_KEY` | **Project Settings → API → anon public** (atau *Publishable key*) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Project Settings → API → service_role** (rahasia; hanya untuk `admin:create`) |
| `ADMIN_EMAIL` | Email admin dari langkah 3 |
| `SIP_SECRET` | Teks acak ≥ 32 karakter. Buat dengan `openssl rand -hex 32` |
| `NEXT_PUBLIC_APP_URL` | Alamat publik situs, mis. `https://sip.pontianak.go.id` (dipakai pada link formulir) |

## 5. Muat data sekolah dari Dapodik
```
npm install
npm run db:seed
```
Skrip membaca `supabase/seed/dapodik.json` (hasil konversi 8 berkas Dapodik yang Anda unggah) dan mengisi 553 satuan pendidikan beserta data tahun ajaran 2025/2026. Skrip aman dijalankan ulang (tidak menduplikasi). Untuk mengganti seluruh data sekolah: `npm run db:seed -- --force` (menghapus sekolah, formulir, dan data tahunan).

Tahun ajaran data diatur lewat variabel `SEED_TAHUN_AJARAN` (default `2025/2026`).

## 6. Jalankan aplikasi
```
npm run dev        # pengembangan: http://localhost:3000
npm run build && npm start   # produksi
```
Masuk dengan email dan kata sandi Admin SIP. Di Supabase **Table Editor** Anda dapat melihat data masuk secara langsung.

## 7. Memperbarui data dari berkas Dapodik baru
1. Letakkan 8 berkas xlsx di satu folder, lalu: `DAPODIK_DIR="path/folder/" PYTHONPATH=scripts python3 scripts/build_dapodik_json.py` (perlu Python 3).
2. `SEED_TAHUN_AJARAN=2026/2027 npm run db:seed -- --force` hanya jika ingin mengganti semua data. Untuk **menambah tahun ajaran** tanpa menghapus, tambahkan baris pada `school_year_data` dengan `tahun_ajaran` baru (grafik tren akan otomatis muncul bila ada ≥ 2 tahun), lalu ubah **Tahun ajaran aktif** di menu Pengaturan.

## 8. Pendataan sekolah melalui link
- Admin membuka **Pendataan Sekolah**, memilih sekolah, menekan **Buat & Kirim Formulir**, lalu mengirim link via WhatsApp/email atau menyalinnya.
- Sekolah membuka link (`/formulir/...`) tanpa akun. Draft dan data kiriman tersimpan di tabel `pendataan_forms`; riwayat di `pendataan_events`.
- Saat admin menekan **Setujui**, data diterapkan ke tabel `schools` (NPSN, kelurahan, koordinat, fasilitas, dll.) dan `school_year_data` (siswa per kelas, guru, tendik, rombel) untuk tahun ajaran aktif.
- Link tidak dapat ditebak (HMAC dengan `SIP_SECRET`), punya masa berlaku, dan dapat dicabut (**Buat ulang link**). **Jangan mengganti `SIP_SECRET`** setelah link dikirim, karena semua link lama akan tidak berlaku.

## 9. Deploy
- **Vercel**: impor repositori, isi semua variabel pada Project Settings → Environment Variables (gunakan *Transaction pooler* untuk `DATABASE_URL`), deploy. Tidak ada penyimpanan berkas lokal sehingga cocok untuk serverless.
- **VPS/server sendiri**: `npm run build` lalu jalankan `npm start` di belakang Nginx/Caddy dengan HTTPS.
- Setelah deploy, pastikan `NEXT_PUBLIC_APP_URL` berisi alamat publik agar link formulir benar.

## 10. Backup dan keamanan
- Supabase menyediakan backup harian pada paket berbayar; pada paket gratis lakukan ekspor berkala (**Database → Backups** atau `pg_dump`).
- Jangan membagikan `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SIP_SECRET`. Jangan commit `.env.local`.
- Ganti kata sandi admin lewat Supabase Dashboard → Authentication → Users.

## 11. Pemecahan masalah
| Gejala | Penyebab/solusi |
|---|---|
| "DATABASE_URL belum diisi" | `.env.local` belum dibuat atau server belum di-restart setelah diubah |
| "Gagal mengakses database" | Skema belum dijalankan (langkah 2) atau `DATABASE_URL`/password salah |
| "Supabase Auth belum dikonfigurasi" | Isi `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ADMIN_EMAIL` |
| "Email atau kata sandi tidak sesuai" | Akun belum dibuat/dikonfirmasi di Supabase Auth |
| "Akun ini tidak memiliki akses Admin SIP" | Email berbeda dengan `ADMIN_EMAIL` |
| Error koneksi di Vercel | Gunakan Transaction pooler (port 6543) pada `DATABASE_URL` |
