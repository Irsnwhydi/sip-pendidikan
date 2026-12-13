# Sumber Data dan Asumsi

## Sumber data
Data sekolah berasal dari 8 berkas rekap Dapodik (`Data_Pokok_Pendidikan.zip`: berkas nomor 5, 6, 8–13), dikonversi oleh `scripts/build_dapodik_json.py` dan dimuat ke Supabase oleh `npm run db:seed`. Tidak ada data karangan:
- 553 satuan pendidikan, 102.793 peserta didik, 5.036 guru, 1.504 tenaga kependidikan.
- Per sekolah: nama, bentuk, status, alamat, kecamatan, kepala sekolah, akreditasi (+TMT), rombel, peserta didik per kelas (L/P), guru, tendik, mebeler, kondisi ruang kepala sekolah/guru/TU, laboratorium, dan sanitasi.

## Data yang belum ada pada Dapodik (dibiarkan kosong, bukan diisi simulasi)
NPSN, kelurahan, kode pos, koordinat, tahun berdiri, telepon, email, pemisahan guru ASN/non-ASN, sertifikasi, serta data ruang kelas dan perpustakaan (berkas Dapodik nomor 7 tidak ada pada unggahan). Semuanya dilengkapi sekolah lewat **Pendataan Sekolah**; setelah disetujui admin, nilainya masuk ke database dan tampil di seluruh modul.

## Asumsi
- Tahun ajaran data Dapodik diasumsikan **2025/2026** (berkas tidak mencantumkannya). Ubah dengan `SEED_TAHUN_AJARAN` saat seed.
- Hanya satu tahun ajaran tersedia; grafik tren dan proyeksi tampil setelah ada ≥ 2 tahun ajaran.
- Pemetaan jenjang: KB/TPA/SPS/TK → PAUD/TK; SD → SD/MI; SMP → SMP/MTs; PKBM dan SKB → PKBM. Berkas tidak memuat MI/MTs (Kemenag).
- Akreditasi "Tidak Terakreditasi", kosong, dan "Terakreditasi" (tanpa peringkat) dipetakan ke `Belum`.
- Ambang rasio siswa:guru awal: PAUD/TK 15, SD 20, SMP 20, PKBM 20 (dapat diubah di Pengaturan).
- Guru PNS dan PPPK pada formulir digabung menjadi "ASN".
- Status pendataan: "Sudah Dikirim" = sekolah baru mengirim; "Menunggu Verifikasi" = admin mulai memeriksa. Persetujuan dapat dari kedua status. Perbaikan dapat diminta juga pada data yang sudah Disetujui.
- Alamat kantor, telepon, nama dan NIP Kepala Dinas pada laporan diisi admin di Pengaturan (belum diketahui).
- Fitur Perencanaan (program, anggaran, monitoring), Notifikasi, Aktivitas, dan Manajemen Pengguna telah dihapus. Admin mengetahui kiriman sekolah dari badge pada menu Pendataan Sekolah dan kartu di Dashboard.
