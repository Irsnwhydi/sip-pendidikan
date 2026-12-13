# Design Tokens (Logo Kota Pontianak + Foto Kantor Terpadu)

Palet diturunkan dari dua sumber. Token ada di `src/app/globals.css` (kanal RGB) dan dipetakan di `tailwind.config.ts`.

**Logo:** kuning `#FFF200`, biru `#00A0E9`, hijau `#A6CE39`, merah `#E31E24`, hitam.
**Foto Kantor Terpadu:** langit biru, strip gedung cyan `#1997D8`, bangunan putih kebiruan, rimbun hijau, papan nama hitam berhuruf emas, bendera merah putih.

| Token | Hex | Asal | Kontras teks putih |
|---|---|---|---|
| primary | #0A6BAD | biru logo/langit | 5,65:1 |
| primary-hover | #085A91 | | 7,29:1 |
| secondary | #3A7A1C | hijau logo/rimbun | 5,28:1 |
| accent | #FFF200 | kuning logo (teks gelap: 15,3:1) | hanya fill dengan teks gelap |
| success | #2E7D32 | hijau | 5,13:1 |
| warning | #9A5B00 | emas papan nama | 5,43:1 |
| danger | #C8102E | merah logo/bendera | 5,88:1 |
| info | #0E7490 | cyan strip gedung | 5,36:1 |
| sidebar | #0F1A26 | hitam papan nama | teks #E2ECF6: 14,8:1 |

Netral memakai slate kebiruan (`neutral-50…900`, teks sekunder `#475A6E`).
Grafik: biru `#0A6BAD`, hijau `#3A7A1C`, emas `#D99A00`, cyan `#00A0E9`, navy `#1E3A5F`, merah `#C8102E`.

## Latar foto
- `public/bg-kantor.webp` (1440 px, 151 KB) dan `public/bg-kantor-sm.webp` (720 px, 55 KB untuk layar ≤ 768 px), dipasang pada `body::before` (posisi tetap) dengan lapisan terang tipis agar tulisan terbaca. Foto dimuat lebih awal (preload) dan di-cache browser 30 hari.
- Konten selalu berada di atas panel putih (kartu, header halaman, tab, tabel); teks tidak pernah langsung di atas foto.
- Halaman login memakai foto yang lebih jelas (`data-bg="photo"`) dengan form di tengah. Saat dicetak, foto dihilangkan.
- Untuk mengganti foto: timpa kedua berkas WebP tersebut dengan nama sama.

Aturan: radius maksimum `rounded-lg`, tanpa gradient dekoratif, status selalu disertai teks (bukan warna saja).
