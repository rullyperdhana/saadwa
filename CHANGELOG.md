# Riwayat perubahan

## Dokumentasi setelah 0.5.0

Ditambahkan catatan keputusan, log sesi, panduan migrasi dan pemulihan. Kontrak kedua proyek diselaraskan dengan API v1 tanpa perubahan runtime.

## 0.5.0

- Kartu aplikasi menampilkan panduan integrasi HTTPS dan pilihan perangkat eksplisit.
- GET /api/v1/devices memeriksa kunci tanpa mengirim pesan. Klien Python, OpenAPI dan templat Nginx mendukung akses backend dari luar VPS.

## 0.4.1

- Pemeriksaan GitHub memisahkan templat layanan, timer dan konfigurasi server dari berkas yang memblokir pembaruan aplikasi. Templat tetap memerlukan instalasi manual.
- Instalasi lama perlu memperbarui peluncur secara manual sekali sebelum aktivasi melalui Pengaturan.

## 0.4.0

- Pengaturan menampilkan versi aktif, revisi Git, pemeriksaan main, aktivasi dan rollback.
- Peluncur mengisolasi rilis, menunggu antrean aktif berhenti, memeriksa kesehatan layanan dan memulihkan versi sebelumnya jika aktivasi gagal.
- Port MySQL dapat diatur dengan SAAD_DB_PORT. Nilai bawaan tetap 8889.
- Tersedia unit systemd, panduan API dan uji rilis dengan repositori sementara.

## 0.3.0

- Penautan QR WhatsApp Web, sesi per perangkat, antrean MySQL, kunci per aplikasi dan klien Python.

## 0.2.0

- Admin lokal, database terpisah, dashboard, simulasi, template dan riwayat.

## Prototipe

- Mockup Ultramarine Blue dalam mode terang dan gelap.
