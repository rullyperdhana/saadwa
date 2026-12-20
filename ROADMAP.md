# Rencana SAAD WhatsApp Gateway

1. **Validasi akun uji.** Tautkan satu perangkat melalui QR dengan pemilik akun. Verifikasi pemulihan setelah restart dan keluarkan perangkat uji. Jangan menyimpan gambar QR.
2. **Uji pengiriman terkendali.** Dengan izin penerima, kirim satu pesan uji. Cocokkan status antrean dengan ponsel. Pastikan pengulangan UUID tidak membuat pesan kedua.
3. **Ketahanan.** Uji dua profil, sesi terputus, pembatalan, antrean kedaluwarsa dan status unknown. Ukur RAM Chrome per perangkat sebelum menentukan kapasitas VPS.
4. **Integrasi E-CALK.** Uji [kontrak](INTEGRATION.md) dengan klien tiruan dan kunci khusus. Implementasi pemicu dilakukan dalam proyek E-CALK.
5. **VPS.** Evaluasi kapasitas aktual. Siapkan akun layanan dan deploy key khusus, cadangan terenkripsi, pemantauan dan simulasi rollback sesuai [panduan operasi](docs/OPERASI.md). Penerapan dijadwalkan terpisah.
