# Kontrak E-CALK PRO ↔ SAAD WhatsApp Gateway

API v1, acuan SAAD v0.5.0. Gateway menyediakan API dan contoh klien Python. Pemanggilan dari E-CALK masih direncanakan. Perbarui kedua salinan dokumen ini ketika kontrak berubah.

## Pembagian tugas

E-CALK memeriksa hak admin atau pembina, cakupan SKPD, persetujuan penerima dan isi notifikasi. Simpan transaksi bisnis terlebih dahulu. Jika gateway tidak tersedia, tampilkan status notifikasi terpisah agar pekerjaan laporan tetap tersimpan. Kirim pengingat singkat tanpa kata sandi, nominal atau lampiran laporan.

SAAD memeriksa kunci aplikasi dan perangkat, mengelola sesi, mengantrekan pesan serta menyimpan status. Kedua aplikasi tidak berbagi tabel, kredensial database atau sesi login.

## Permintaan dari backend

- Untuk instalasi satu mesin, gunakan http://127.0.0.1:5053. Alamat loopback di komputer lain menunjuk ke komputer itu sendiri. Untuk host lain gunakan koneksi privat atau HTTPS terverifikasi. Klien Python mendukung SAAD_HTTPS=1 untuk https://wa.appsaad.site. Periksa tujuan sebelum memakai kunci.
- GET /api/v1/devices memeriksa kunci dan daftar perangkat yang diizinkan tanpa pengiriman. Pastikan perangkat tujuan online.
- Gunakan Authorization Bearer dengan SAAD_API_KEY khusus aplikasi. Simpan di server pemanggil. Jangan sertakan Origin, cookie admin atau kunci di browser.
- POST /api/v1/messages dengan Content-Type application/json. Kolom device adalah ID perangkat integer, key adalah UUID tetap per kejadian dan penerima, to adalah nomor internasional 8–15 digit, message adalah teks 1–500 karakter.
- HTTP 202 mengembalikan id dan status antrean. Simpan id untuk GET /api/v1/messages/{id}. Status sent berarti WhatsApp Web mengembalikan ID pesan. Penerimaan di ponsel belum terbukti.
- Untuk timeout atau 503 ulangi dengan UUID dan isi yang sama. Saat 429 tunggu batas laju. Periksa kunci untuk 401, pemetaan untuk 403 dan perangkat atau konflik UUID untuk 409. Jika unknown, periksa ponsel sebelum tindakan berikutnya.

## Uji penerimaan

Gunakan data fiktif pada SAAD --test port 15053. Klien integrations/saad_client.py menggunakan 5053 secara bawaan. Matikan SAAD_HTTPS dan tetapkan SAAD_LOCAL_PORT=15053 dengan kunci uji atau gunakan transport tiruan. Mode simulasi antarmuka tidak mematikan API nyata. Pastikan kunci aplikasi lain ditolak, pengulangan UUID menghasilkan satu pekerjaan, dan kegagalan gateway tidak mengubah angka laporan.

[Rincian API](https://github.com/rullyperdhana/saadwa/blob/main/docs/API.md) · [Klien Python](https://github.com/rullyperdhana/saadwa/blob/main/integrations/saad_client.py)
