# SAAD WhatsApp Gateway 0.5.0

[Konteks](PROJECT_CONTEXT.md) · [Keputusan](DECISIONS.md) · [Log sesi](SESSION_LOG.md) · [Migrasi MacBook](MIGRATION.md) · [Pemulihan](RECOVERY.md) · [Perubahan](CHANGELOG.md) · [Rencana](ROADMAP.md) · [Integrasi](INTEGRATION.md)

[Instalasi dan operasi VPS](docs/OPERASI.md) · [REST API](docs/API.md) · [Riwayat perubahan](CHANGELOG.md) · [Catatan rilis](RELEASE_NOTES.md)

Gateway mandiri untuk pengiriman WhatsApp multi aplikasi dan multi perangkat. Di Pengaturan, administrator dapat memeriksa rilis GitHub dan kembali ke revisi sebelumnya. Peluncur memerlukan checkout Git. Kode yang belum di-commit tidak dijalankan oleh npm start.

SAAD berjalan lokal. Gunakan Chrome di macOS atau tentukan SAAD_CHROME saat menjalankan server. Buka [SAAD](http://127.0.0.1:5053/) dan buat administrator pertama dengan kata sandi unik sepanjang 12–128 karakter. Sesi berlaku 8 jam. Hanya jalankan pada komputer tepercaya karena akses pertama dapat membuat admin.

## Menjalankan kembali

Aktifkan MySQL MAMP di 127.0.0.1 port 8889. Dari direktori proyek jalankan `npm start` menggunakan Node.js 22.18 atau lebih baru. Instalasi lokal sudah memiliki database dan dependensi.

## Koneksi WhatsApp

1. Gunakan tampilan WhatsApp. Klik nama mode di header untuk beralih ke simulasi. Mode hanya mengubah tampilan dan pengiriman manual. API selalu menggunakan antrean WhatsApp.
2. Buka Perangkat, pilih Tautkan WhatsApp dan Hubungkan via QR. Di ponsel pilih WhatsApp → Perangkat tertaut → Tautkan perangkat. Pindai QR langsung dari layar komputer. Ulangi pada kartu lain untuk nomor berbeda.
3. Satu profil Chrome per perangkat disimpan di .saad-sessions. Lindungi folder ini seperti kredensial. Server mencoba memulihkan profil saat mulai. Jika terputus, buka kembali kartu perangkat. Untuk melepas tautan gunakan Kelola sesi → Keluar dari WhatsApp dan verifikasi di ponsel.
4. Atur perangkat yang diizinkan di Aplikasi. Gunakan Pesan baru untuk penerima yang menyetujui notifikasi. Periksa nomor dan isi sebelum konfirmasi. Riwayat pesan berisi hingga 500 entri dan memungkinkan pembatalan sebelum diproses.

Koneksi menggunakan whatsapp-web.js melalui WhatsApp Web, tidak berafiliasi dengan Meta. Ada risiko akun dibatasi dan perubahan WhatsApp Web dapat memutus layanan. Gunakan nomor uji. Jangan membuka port ini ke publik. Isi pesan dan nomor tersimpan di MySQL lokal. Profil dan kunci harus tetap privat.

## API lokal untuk E-CALK PRO

Buka Integrasi API → E-CALK PRO v2 → Kelola API → Buat kunci. Salin sekali ke penyimpanan rahasia backend pemanggil sebagai SAAD_API_KEY. Penggantian atau pencabutan menghentikan akses kunci lama. Pekerjaan yang sudah diterima perlu dibatalkan terpisah. Kode pemanggil tersedia di [integrations/saad_client.py](integrations/saad_client.py). Belum dipasang di E-CALK.

Gunakan HTTP dari backend pada komputer yang sama, tanpa header Origin, dengan Authorization berupa Bearer diikuti kunci. POST /api/v1/messages menerima application/json dengan device berupa ID angka, to berupa nomor internasional, message sepanjang 1–500 karakter dan key berupa UUID unik per pemberitahuan. Simpan UUID sebelum mengirim. Jika respons terputus ulangi dengan UUID dan isi yang sama. HTTP 202 mengembalikan id dan status. GET /api/v1/messages/{id} hanya dapat dibaca oleh aplikasi pemilik. HTTP 409 menunjukkan konflik atau perangkat offline, 429 menunjukkan batas 15 permintaan baru per menit per perangkat.

Antrean diproses per perangkat dengan jeda minimal empat detik antar siklus. Pesan menunggu kedaluwarsa setelah satu jam. Status queued berarti menunggu, sending sedang diproses, sent berarti WhatsApp Web mengembalikan ID pesan dan belum membuktikan penerimaan. Status unknown memerlukan pengecekan manual sebelum pengiriman ulang. Status failed dan cancelled menandakan gagal dan dibatalkan. Perubahan nomor pengirim atau pencabutan akses perangkat diperiksa sebelum pengiriman. Dashboard mengelompokkan unknown sebagai perlu dicek dan mengecualikan pesan dibatalkan.

## Isolasi dan pengujian

| Lingkungan | Port HTTP | MySQL | Akun | Konfigurasi |
|---|---|---|---|---|
| Lokal | 5053 | saad_whatsapp | saad_local | .env |
| Uji | 15053 | saad_whatsapp_test | saad_test | .env.test |

Jalankan `npm run check`. Untuk uji integrasi jalankan `npm run start:test` lalu `npm test` di terminal lain. Hentikan server uji dengan Ctrl+C. Pengujian memakai relasi awal aplikasi dan perangkat contoh, membuat admin uji jika diperlukan dan menambah pesan simulasi di database uji.

## Instalasi baru saja

Jalankan `npm ci`. Sediakan kata sandi root MySQL sementara dalam variabel lingkungan MYSQL_PWD melalui prompt tersembunyi. Jalankan `npm run setup` dan `npm run setup -- --test`, lalu hapus variabel dengan `unset MYSQL_PWD`. Setup membuat database dan akun khusus dari schema.sql dan stage3.sql. Jangan membagikan berkas .env atau .env.test. Simpan cadangan konfigurasi terpisah dari kode.
