# Log sesi SAAD WhatsApp Gateway

Ringkasan percakapan bersama E-CALK dan riwayat teknis repo. Acuan terakhir saat penyusunan adalah main c9f7d4d, paket v0.5.0. Revisi pada perangkat atau VPS perlu diperiksa terpisah.

## Urutan pekerjaan

1. **Kebutuhan awal.** Pendaftaran mandiri operator dan notifikasi oleh pembina atau admin memicu pembahasan Fonnte dan gateway sendiri. Dipilih layanan terpisah yang dapat digunakan beberapa aplikasi. Kapasitas VPS perlu dinilai berdasarkan jumlah sesi yang benar-benar aktif.
2. **Tahap visual.** Mockup Ultramarine Blue mempertahankan sidebar, ringkasan, aplikasi, perangkat, template, riwayat, API dan pengaturan. Lihat [mockup](mockup/index.html).
3. **v0.2.0.** Dibangun admin lokal, aplikasi dan perangkat contoh, template serta simulasi. MySQL lokal dan uji memakai database serta akun berbeda. Kolom hash admin diperlebar setelah uji pembuatan akun gagal. Uji browser mencakup tema, tampilan seluler, penyimpanan dan logout.
4. **v0.3.0.** Ditambahkan QR, profil per perangkat, outbox, status dan pembatalan, rotasi kunci, API serta klien Python. Uji QR memakai profil sementara. Masalah Chrome yang tidak tertutup ditangani dengan penyesuaian kompatibilitas Puppeteer. Uji API menggunakan dua sesi tiruan, penolakan akses lintas aplikasi dan UUID ganda.
5. **v0.4.0 · 8144de4.** Push pertama ke saadwa. Percobaan repo sementara menguji aktivasi, rollback, pemulihan otomatis versi gagal dan penolakan perubahan skema. Pemeriksaan GitHub melalui aplikasi uji berhasil. Unit VPS dan panduan tersedia. Uji ini tidak membuktikan penerapan pada VPS.
6. **Pemisahan percakapan · a76a76f.** Konteks, pedoman dan kontrak ditambahkan. Percakapan SAAD sempat gagal memulai respons karena ketidakcocokan model Codex. Pulihkan konteks dari dokumen tanpa membuat ulang gateway.
7. **v0.4.1 · 67f18c9.** Menurut riwayat repo, templat deployment dipisahkan dari perubahan runtime. Instalasi dengan peluncur lama perlu ditinjau manual.
8. **v0.5.0 · c9f7d4d.** Riwayat repo mencatat panduan HTTPS per aplikasi, OpenAPI, pemilihan perangkat dan GET /api/v1/devices. Gunakan [panduan API](docs/API.md) untuk validasi. Ketersediaan endpoint eksternal, instalasi aktif, pengiriman nyata dan integrasi E-CALK tidak diuji dalam sesi dokumentasi ini.

## Sesi berikutnya

Bandingkan versi package.json, HEAD, /healthz dan Pengaturan. Pastikan status sesi nyata dan backlog sebelum mengaktifkan salinan. Baca [keputusan](DECISIONS.md), [integrasi](INTEGRATION.md) dan [rencana](ROADMAP.md). Catat tanggal, revisi, keputusan, uji simulasi atau nyata, batas pengujian serta pekerjaan tersisa tanpa menyimpan QR, token, nomor, isi pesan atau profil pengguna.
