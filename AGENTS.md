# Pedoman SAAD WhatsApp Gateway

Mulai dari [konteks](PROJECT_CONTEXT.md), [rencana](ROADMAP.md) dan [integrasi](INTEGRATION.md). Jalankan perintah dari akar SAAD-WhatsApp-Gateway. Jika Codex membuka folder induk, masuk ke subfolder ini dahulu.

- Batasi perubahan pada repo saadwa. Jangan memakai database, .env, deploy key, folder unggahan atau layanan E-CALK.
- Jangan menampilkan atau menyimpan QR, token, nomor asli, isi pesan nyata, dump, profil Chrome atau kredensial di Git, log uji dan dokumentasi.
- Gunakan npm run check untuk kode. Jalankan npm run test:releases saat port 15053 kosong. Untuk uji API gunakan npm run start:test lalu npm test dari terminal kedua. Gunakan database uji saja karena pengujian mengubah kunci dan antrean.
- Pengiriman nyata memerlukan persetujuan pengguna untuk tujuan dan isi. Mode simulasi UI tidak menonaktifkan API nyata.
- npm start menjalankan snapshot Git. Periksa revisi aktif sebelum menguji perubahan. Ikuti [operasi](docs/OPERASI.md) untuk rilis dan pemulihan. Perbarui panduan API jika kontrak berubah.

## Kelanjutan antarperangkat

Baca [keputusan](DECISIONS.md) dan [log sesi](SESSION_LOG.md) sebelum melanjutkan pekerjaan. Setelah perubahan penting, catat alasan, hasil uji dan pekerjaan terbuka sebelum push. Pisahkan bukti privat dari dokumentasi Git. Saat pindah perangkat ikuti [migrasi](MIGRATION.md) dan [pemulihan](RECOVERY.md).
