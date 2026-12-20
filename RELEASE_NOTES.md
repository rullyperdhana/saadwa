# SAAD WhatsApp Gateway v0.4.0

Rilis GitHub pertama. Setelah masuk pilih **Pengaturan → Periksa GitHub**. Tombol rollback tersedia sesudah satu aktivasi berhasil. Rilis ini tidak memerlukan perubahan tabel dari v0.3.0.

Peluncur menjalankan kode yang sudah di-commit. Untuk instalasi lama, siapkan checkout Git tersendiri dan ikuti [panduan operasi](docs/OPERASI.md). Jangan menyalin database atau sesi dari aplikasi lain.

Aktivasi membuat SAAD berhenti sebentar. API pemanggil harus mempertahankan UUID saat mengulang permintaan yang responsnya terputus. Status sehat memeriksa layanan dan MySQL, tanpa memastikan perangkat WhatsApp telah selesai login.

Pengujian memakai sesi tiruan. Uji kirim nyata memerlukan nomor milik pengguna dan persetujuan penerima. Koneksi WhatsApp Web tidak resmi dapat berubah atau menyebabkan pembatasan akun.
