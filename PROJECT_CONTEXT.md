# SAAD WhatsApp Gateway

[Konteks](PROJECT_CONTEXT.md) · [Keputusan](DECISIONS.md) · [Log sesi](SESSION_LOG.md) · [Migrasi MacBook](MIGRATION.md) · [Pemulihan](RECOVERY.md) · [Perubahan](CHANGELOG.md) · [Rencana](ROADMAP.md) · [Integrasi](INTEGRATION.md)

Acuan awal pemisahan adalah [saadwa](https://github.com/rullyperdhana/saadwa) pada main, commit 8144de4, v0.4.0. Saat dokumentasi migrasi disusun, main berada di c9f7d4d dan package.json menunjukkan v0.5.0. Periksa /healthz dan Pengaturan untuk revisi aktif. Peluncur dapat menjalankan revisi berbeda dari HEAD.

| Lingkungan | Port HTTP loopback | Database MySQL | Konfigurasi |
|---|---|---|---|
| Lokal | 5053 | saad_whatsapp | .env |
| Pengujian | 15053 | saad_whatsapp_test | .env.test |

Node.js menjalankan src/server.ts untuk autentikasi, API dan akses MySQL. src/wa.ts mengelola QR, sesi Chrome per perangkat dan antrean. public/ memuat antarmuka Ultramarine Blue terang dan gelap. supervisor.mjs mengendalikan aktivasi dan rollback. Profil privat tersimpan di .saad-sessions/.

QR sementara berhasil dibuat. Uji dua sesi tiruan, API dan pemulihan versi pernah lulus. Penautan akun pengguna, pemulihan sesi nyata, pengiriman ke penerima, penerapan VPS dan pemanggilan dari E-CALK belum terverifikasi. WhatsApp Web melalui whatsapp-web.js adalah integrasi tidak resmi dengan risiko pembatasan akun.

[Operasi](docs/OPERASI.md) · [API](docs/API.md) · [Rencana](ROADMAP.md) · [Integrasi](INTEGRATION.md)
