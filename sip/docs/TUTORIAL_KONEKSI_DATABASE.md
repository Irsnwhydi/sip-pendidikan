# Tutorial: Menghubungkan Website ke Database (Supabase)

Panduan langkah demi langkah untuk pemula. Waktu sekitar 20 menit. Anda membutuhkan: Node.js 20+, folder proyek ini, dan akun email.

> Ringkasnya: **Supabase** menyimpan data (database + akun login admin). Website membaca nilai koneksi dari file **`.env.local`**. Setelah file itu benar, `npm run db:check` memeriksa semuanya otomatis.

---

## 1. Buat proyek di Supabase
1. Buka https://supabase.com → **Start your project** → masuk (GitHub atau email).
2. Klik **New project**.
3. Isi:
   - **Project name**: `sip pendidikan`
   - **Database password**: klik **Copy** lalu **simpan di Notepad**. Gunakan huruf dan angka saja (hindari `@ # / : ?`).
   - **Region**: **Southeast Asia (Singapore)**.
   - **Security**: hilangkan centang *Automatically expose new tables*; centang *Enable automatic RLS*.
4. Klik **Create new project**, tunggu ±2 menit sampai dashboard terbuka.

## 2. Buat tabel database
1. Menu kiri → **SQL Editor** → **New query**.
2. Buka file `supabase/migrations/001_init.sql` dari folder proyek dengan Notepad/VS Code. **Salin semua isinya**, tempel ke editor, klik **Run**.
3. Muncul *Success*. Cek **Table Editor**: ada tabel `schools`, `school_year_data`, `pendataan_forms`, dst.
4. (Disarankan) ulangi untuk `supabase/migrations/002_performance.sql` (menambah indeks agar lebih cepat).

## 3. Buat akun Admin SIP
1. Menu kiri → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Isi email dan kata sandi kuat. **Centang Auto Confirm User**. Klik **Create user**.
3. Catat emailnya (ini `ADMIN_EMAIL`).

## 4. Isi file `.env.local`
Di folder proyek, **salin** `.env.example` → ubah namanya menjadi **`.env.local`** (di Windows pastikan ekstensi file ditampilkan agar tidak menjadi `.env.local.txt`). Isi nilai berikut, satu baris per variabel, **tanpa spasi di sekitar `=` dan tanpa tanda kutip**.

| Variabel | Diambil dari mana |
|---|---|
| `DATABASE_URL` | Tombol hijau **Connect** (bar atas dashboard) → tab **Connection string** → **Session pooler** → salin. Ganti `[YOUR-PASSWORD]` (termasuk kurung siku) dengan password database langkah 1. |
| `SUPABASE_URL` | **Project Settings** (ikon roda gigi) → **Data API** → **Project URL** (`https://xxxx.supabase.co`) |
| `SUPABASE_ANON_KEY` | **Project Settings** → **API Keys** → **Publishable key** (atau kunci **anon** pada tab *Legacy*) |
| `SUPABASE_SERVICE_ROLE_KEY` | Boleh dikosongkan |
| `ADMIN_EMAIL` | Email admin dari langkah 3 |
| `SIP_SECRET` | Teks acak ≥ 32 karakter. PowerShell: `-join ((48..57)+(97..122) \| Get-Random -Count 40 \| % {[char]$_})` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` (ganti ke alamat situs saat sudah online) |

Contoh (nilai contoh, bukan asli):
```
DATABASE_URL=postgresql://postgres.abcd1234:PasswordAnda123@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres
SUPABASE_URL=https://abcd1234.supabase.co
SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxx
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_EMAIL=admin@dinas.go.id
SIP_SECRET=7f3a9c1e5b8d2046a1c3e5f7091b2d4c6e8a0b1d
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
**Pilih Session pooler**, bukan *Direct connection* (Direct hanya IPv6 dan sering gagal di jaringan di Indonesia). Jangan bagikan isi `.env.local` kepada siapa pun.

## 5. Periksa koneksi otomatis
```
npm install
npm run db:check
```
Skrip menguji lima hal: berkas `.env.local`, isi variabel, koneksi database, tabel dan data, serta Supabase Auth. Setiap masalah ditandai ✘ beserta langkah perbaikan (→). Untuk menguji login admin juga:
```
npm run db:check -- --login
```
(kata sandi ditanyakan, tidak disimpan).

## 6. Muat data sekolah (sekali saja)
```
npm run db:seed
```
Hasil yang benar: `Selesai: 553 satuan pendidikan dimuat ...`. Jalankan `npm run db:check` lagi; semua harus ✔.

## 7. Jalankan website
- **Uji kecepatan / pemakaian sebenarnya (disarankan):**
  ```
  npm run serve
  ```
  Buka http://localhost:3000. (Mengakses dari HP/komputer lain di jaringan yang sama: `http://IP-KOMPUTER:3000`.)
- **Hanya untuk mengembangkan kode:** `npm run dev`. Mode ini **jauh lebih lambat** (kompilasi per halaman, tanpa optimasi; tandanya ada ikon **N** di kiri bawah layar). Jangan menilai kecepatan website dari mode ini.

Masuk dengan email dan kata sandi admin dari langkah 3.

## 8. Melihat data langsung di Supabase
**Table Editor** → pilih tabel. Misalnya `schools` (553 baris). Setelah Anda menambah sekolah atau sekolah mengirim formulir di website, barisnya muncul di sini (`pendataan_forms`, `pendataan_events`, `school_year_data`).

---

## Pemecahan masalah
| Pesan / gejala | Penyebab dan solusi |
|---|---|
| `DATABASE_URL tidak dapat dibaca` | Password mengandung karakter khusus. Reset password (Project Settings → Database) menjadi huruf+angka saja, lalu perbarui `DATABASE_URL`. |
| `Password database salah` | Password di `DATABASE_URL` tidak sama dengan password proyek. Reset lalu salin ulang. |
| `Alamat database tidak ditemukan` / `kehabisan waktu` | Ganti ke **Session pooler** (tombol Connect). Periksa internet. |
| `Tenant or user not found` | Salin ulang connection string; pengguna harus berbentuk `postgres.xxxxxx`. |
| `Tabel belum ada` | Jalankan `001_init.sql` di SQL Editor (langkah 2). |
| `Tabel schools masih kosong` | `npm run db:seed` (langkah 6). |
| `SUPABASE_ANON_KEY ditolak` | Salin ulang Publishable/anon key (Project Settings → API Keys). |
| Login: `Email atau kata sandi tidak sesuai` | Akun belum dibuat atau *Auto Confirm User* tidak dicentang (langkah 3). |
| Login: `Akun ini tidak memiliki akses Admin SIP` | Email berbeda dengan `ADMIN_EMAIL`. |
| Perubahan `.env.local` tidak berpengaruh | Hentikan server (Ctrl+C) lalu jalankan lagi. |
| Halaman lama memuat / abu-abu | Pastikan memakai `npm run serve`, bukan `npm run dev`. |

## Saat dipasang online (Vercel / server)
Isi variabel yang sama di pengaturan *Environment Variables* hosting. Untuk Vercel gunakan **Transaction pooler** (port 6543) pada `DATABASE_URL`, dan isi `NEXT_PUBLIC_APP_URL` dengan alamat situs. Jangan mengganti `SIP_SECRET` setelah link formulir dikirim ke sekolah.
