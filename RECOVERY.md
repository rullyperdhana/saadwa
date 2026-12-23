# Pemulihan SAAD WhatsApp Gateway

## Tentukan jenis kegagalan

| Gejala | Tindakan |
|---|---|
| Percakapan Codex gagal | Buka percakapan baru dengan model yang tersedia dan gunakan [pesan pembuka](MIGRATION.md). Tidak perlu melakukan restore database. |
| UI gagal setelah update | Periksa /healthz, revisi Pengaturan, .releases/state.json dan history.jsonl di folder yang sama. Ikuti [rollback](docs/OPERASI.md) untuk rilis kompatibel. |
| Login meminta setup padahal admin sudah ada | Jangan membuat admin pengganti sebelum memeriksa port dan database. Pastikan layanan lokal tidak tertukar dengan layanan uji. |
| Sesi offline | Periksa Chrome, perangkat tertaut di ponsel dan instans lain yang memakai profil. Tautkan ulang melalui QR dengan pemilik nomor. |
| Respons kirim terputus | Cari ID pekerjaan dan UUID yang sama. Periksa status lewat GET. Jangan mengulang dengan UUID baru. Untuk unknown periksa WhatsApp secara manual. |
| Kunci hilang atau bocor | Cabut atau putar kunci aplikasi terkait. Perbarui penyimpanan backend dan periksa antrean yang sudah diterima. Keluarkan sesi perangkat yang tidak dikenal. |

## Jika data harus dipulihkan

1. Putuskan pemanggil, hentikan layanan SAAD dan pertahankan salinan keadaan terakhir. Jangan menghentikan MySQL bersama atau E-CALK.
2. Cocokkan checksum, waktu dan skema cadangan. Pulihkan dahulu pada MySQL terisolasi tanpa pekerja pengiriman. Periksa sasaran USE pada dump. Gunakan akun yang dibatasi pada database SAAD.
3. Cocokkan admin, aplikasi, perangkat, app_devices, template, kunci dan outbox dengan catatan privat. Cadangan lama dapat mengembalikan kunci yang pernah dicabut dan pekerjaan yang sudah terkirim. Rekonsiliasi keduanya sebelum menghubungkan jaringan.
4. Periksa queued dan sending sebelum startup. Pekerja dapat memproses queued saat perangkat online. Pekerjaan sending yang terputus dapat berubah menjadi unknown. Jangan menjalankan npm start pada salinan uji data nyata.
5. Gunakan konfigurasi privat yang sesuai dan satu instans saja. Jika profil lama gagal, tautkan ulang. Verifikasi admin, /healthz, pemetaan dan GET perangkat tanpa pesan. Periksa juga bahwa kunci lama yang dicabut tetap ditolak.
6. Jika pemeriksaan gagal, hentikan instans baru. Bandingkan pekerjaan yang mungkin sudah terkirim sebelum mengaktifkan kembali instans lama. Catat waktu, revisi, keputusan dan hasil tanpa data penerima.

Rollback kode tidak menghapus pesan yang terkirim. GitHub tidak dapat memulihkan database, token atau sesi privat yang tidak dicadangkan.
