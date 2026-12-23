# Pindah MacBook · SAAD WhatsApp Gateway

Panduan manual untuk pemindahan satu instans. Jika Mac lama hanya dipakai sebagai lingkungan pengembangan dan gateway aktif berada di VPS, pertahankan layanan VPS. Jangan menduplikasi profil atau antrean aktif ke Mac baru.

## Inventaris privat

- Catat versi Node, npm, Chrome dan MySQL, port, revisi Git, /healthz, versi Pengaturan, daftar aplikasi, pemetaan perangkat dan jumlah pekerjaan per status. Jika versi aktif berbeda dari HEAD, simpan kedua revisi dan riwayat rilis.
- Hentikan permintaan baru dari backend pemanggil. Periksa queued, sending dan unknown. Tunggu pekerjaan selesai atau putuskan penanganannya sebelum menghentikan SAAD. Jangan membuat salinan aktif dari antrean yang masih berjalan.
- Setelah layanan dan Chrome khusus SAAD berhenti, simpan dump konsisten saad_whatsapp, .env dan catatan rilis dalam arsip terenkripsi. Simpan profil .saad-sessions hanya jika diperlukan. Pisahkan kunci pemulihan. Pastikan checksum dan isi arsip dapat diverifikasi.
- Simpan rahasia klien di penyimpanan privat masing-masing aplikasi. Hash kunci di database tidak menyediakan salinan token asli. Database uji dapat dibuat ulang secara terpisah. Jangan menaruh token, QR atau riwayat pesan di Git.

## Instalasi pada Mac baru

1. Pasang Git, Node sesuai package.json, npm, MySQL dan Chrome. Clone https://github.com/rullyperdhana/saadwa.git dengan riwayat yang memuat revisi tujuan. Gunakan checkout kompatibel dan jalankan npm ci. Jangan menyalin node_modules atau folder build lama.
2. Periksa SAAD_DB_PORT dan lokasi Chrome. Untuk instalasi kosong ikuti [panduan operasi](docs/OPERASI.md). Untuk data lama ikuti [prosedur pemulihan](RECOVERY.md). Jangan menjalankan setup lokal di atas database lama.
3. Uji kode dengan npm run check. Jalankan npm run test:releases ketika 15053 kosong. Untuk uji API gunakan hanya database uji, .env.test dan npm run start:test. Jalankan npm test di terminal lain. Uji tersebut mengubah kunci uji.
4. Verifikasi bahwa instans sumber sudah berhenti dan antrean aman sebelum npm start. Periksa http://127.0.0.1:5053/healthz, login admin, template dan pemetaan. Tautkan ulang nomor uji bersama pemilik bila diperlukan.
5. Gunakan GET /api/v1/devices dengan kunci khusus melalui backend untuk pemeriksaan tanpa mengirim pesan. Aktifkan kembali pemanggil setelah memastikan hanya satu gateway yang bertugas. Jika gagal, hentikan salinan baru sebelum kembali ke sumber.

## Melanjutkan chat

Buka folder SAAD-WhatsApp-Gateway di Codex. Git menyimpan dokumen proyek, bukan riwayat lengkap chat. Simpan ringkasan tambahan dan lampiran yang dibutuhkan secara privat.

> Baca AGENTS.md, PROJECT_CONTEXT.md, DECISIONS.md, SESSION_LOG.md, ROADMAP.md dan INTEGRATION.md. Ringkas status SAAD serta langkah berikutnya. Jangan memulai layanan atau mengirim pesan selama pemeriksaan awal.
