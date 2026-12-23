# Catatan keputusan SAAD WhatsApp Gateway

| Keputusan | Alasan dan batas |
|---|---|
| Gateway mandiri | Notifikasi E-CALK dapat dikembangkan bersama aplikasi lain tanpa berbagi tabel atau siklus rilis. Fonnte sempat dipertimbangkan. Implementasi yang tercatat menggunakan whatsapp-web.js. |
| Dashboard minimalis | Tema Ultramarine Blue terang dan gelap mengikuti pilihan pengguna. Indikator simulasi dan WhatsApp perlu dibedakan agar uji tidak mengirim pesan nyata. |
| Multi aplikasi dan perangkat | Satu kunci per aplikasi, izin eksplisit per perangkat dan profil Chrome terpisah. Untuk nomor berbeda, tautkan kartu perangkat yang berbeda. |
| Antrean tersimpan | Gunakan UUID tetap per kejadian dan penerima. Respons 202 berarti diterima antrean. Untuk hasil unknown periksa ponsel dahulu agar pesan tidak terkirim dua kali. |
| API hanya dari backend | Kunci disimpan di server pemanggil. Gunakan loopback pada mesin yang sama atau jalur HTTPS terverifikasi dari luar. GET perangkat menjadi pemeriksaan awal tanpa pesan. |
| Rilis mandiri | Supervisor memuat snapshot Git dan mempertahankan versi sebelumnya. Lindungi database, .env dan profil. Pembaruan templat layanan terpisah dari aktivasi kode. |
| Migrasi satu instans | Hindari dua pekerja memproses antrean yang sama. Utamakan penautan ulang pada komputer baru jika profil Chrome tidak dapat dipulihkan dengan aman. |

## Batas verifikasi

WhatsApp Web adalah integrasi tidak resmi. Perubahan layanan dan risiko pembatasan akun tetap ada. Uji QR dan simulasi tidak membuktikan penerimaan pesan nyata. Sebelum mengubah kapasitas atau menambah perangkat, ukur jumlah sesi, memori dan latensi pada mesin tujuan. Lihat [rencana](ROADMAP.md).
