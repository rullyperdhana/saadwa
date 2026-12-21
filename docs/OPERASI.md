# Instalasi, pemeliharaan dan pemulihan

## Lokal

Gunakan checkout Git penuh dari rullyperdhana/saadwa, Node.js 22.18 atau lebih baru yang kompatibel dengan lockfile, npm, Git, Chrome dan MySQL 8. Jalankan dengan akun khusus tanpa hak root. Untuk instalasi baru saja, gunakan Bash.

```bash
git clone https://github.com/rullyperdhana/saadwa.git
cd saadwa
npm ci
export SAAD_DB_PORT=8889
read -rsp 'Kata sandi admin MySQL: ' MYSQL_PWD
export MYSQL_PWD
npm run setup
unset MYSQL_PWD
npm start
```

Setup membuat saad_whatsapp dan saad_local serta menulis .env dengan hak 0600. Untuk basis data yang sudah terpasang, gunakan konfigurasi lama dan lewati setup. Jangan menimpa .env. Setel SAAD_CHROME jika lokasi Chrome berbeda. Segera buat akun admin di http://127.0.0.1:5053/ sebelum memberi akses pengguna lain.

## VPS Linux

1. Sediakan pengguna sistem khusus saadwa dengan home /var/lib/saadwa dan direktori /opt/saadwa. Keduanya milik saadwa. Jangan memakai direktori, akun database, deploy key atau unit layanan E-CALK.
2. Pasang Git, Node, npm dan Chrome dengan sandbox yang berfungsi. Periksa path di [unit systemd](../deploy/saadwa.service). Gunakan deploy key GitHub baca saja khusus saadwa untuk repo privat. Verifikasi host GitHub dan gunakan origin git@github.com:rullyperdhana/saadwa.git. Jangan menuliskan token dalam remote.
3. Sebagai saadwa, clone ke /opt/saadwa, jalankan npm ci dan setup di atas dengan port MySQL VPS, biasanya 3306. Jika root hanya lewat soket, minta DBA membuat database dari schema.sql lalu stage3.sql dan akun lokal saad_local dengan SELECT, INSERT, UPDATE, DELETE hanya pada database SAAD. Isi .env dari contoh dan tetapkan chmod 600.
4. Sebagai administrator sistem, salin unit ke /etc/systemd/system/saadwa.service. Jalankan systemctl daemon-reload dan systemctl enable --now saadwa. Periksa journalctl -u saadwa dan curl http://127.0.0.1:5053/healthz.
5. Pertahankan binding loopback. Untuk administrasi jarak jauh gunakan tunnel privat terautentikasi, misalnya ssh -L 5053:127.0.0.1:5053 pengguna@server saat port lokal 5053 tersedia. Aplikasi memeriksa Host dan Origin, sehingga gunakan port lokal 5053. Jangan membuka port gateway ke internet.

### API HTTPS publik opsional

Pada wa.appsaad.site, pasang templat deploy/wa-https.conf beserta konfigurasi HTTP setelah sertifikat tersedia. Verifikasi dengan nginx -t sebelum reload. Port 5053 tetap loopback. API eksternal hanya mengizinkan jalur perangkat dan pesan lewat HTTPS, tanpa cookie admin atau Origin. Batas Nginx 10 permintaan per detik per alamat sumber dengan burst 20 berlaku di samping batas pengiriman per perangkat. Di belakang proxy, alamat sumber bisa dipakai bersama. Pastikan proxy tidak menyimpan respons API dalam cache. Setelah rollback periksa kembali konfigurasi Nginx secara manual.

## Update dan rollback

- Pastikan akses baca Git melalui git ls-remote origin refs/heads/main. Lindungi main dengan review karena kode yang disetujui dapat mengakses kredensial SAAD.
- Di Pengaturan pilih Periksa GitHub. Cocokkan revisi dan versi. Pembaruan hanya mengambil main yang melanjutkan riwayat aktif. Perubahan lokal terpantau Git menghalangi aktivasi.
- Peluncur menyalin lima berkas runtime dari commit yang dipilih ke .releases/build-*. Node memeriksa sintaks. Versi paket boleh berubah, dependensi dan skrip instalasi harus sama. Skema, skrip deployment dan peluncur tetap memblokir aktivasi.
- Perubahan templat langsung di deploy/ dengan nama alfanumerik, tanda hubung atau garis bawah dan akhiran .service, .timer atau .conf dilaporkan terpisah dari penghalang aktivasi. Tinjau perbedaan terhadap baseline sebelum memperbarui. Aktivasi dan rollback tidak memasang atau mengembalikan templat, dokumentasi maupun klien integrasi. Jika rilis memerlukan konfigurasi baru, siapkan secara manual terlebih dahulu.
- Aktivasi menghentikan penerimaan permintaan, menunggu pekerjaan aktif dan menutup Chrome. Batas berhenti 45 detik. Peluncur menunggu /healthz dengan revisi baru. Kegagalan saat aktivasi memicu percobaan pemulihan versi sebelumnya. Periksa ulang status perangkat sesudahnya.
- Pilih Rollback untuk kembali satu langkah. Hanya kode runtime yang beralih. Pesan yang sudah dikirim tidak dapat ditarik. Proses startup menandai pekerjaan sending yang terputus sebagai unknown.
- Checkout Git tetap pada baseline. Lihat revisi aktif di /healthz, .releases/state.json dan riwayat .releases/history.jsonl. Git menyimpan referensi refs/saad/releases. Jangan menjalankan dua instans untuk database yang sama.
- Jika layanan tidak bisa dibuka, hentikan hanya SAAD. Simpan salinan direktori .releases dan pindahkan state.json ke tempat cadangan di luar proyek. Mulai ulang untuk kembali ke HEAD instalasi. Gunakan hanya bila skema dan dependensi masih kompatibel.
- Untuk perubahan manual, siapkan clone baru di direktori terpisah, tinjau diff dan migrasi, jalankan npm ci dan uji dengan database terpisah. Hentikan SAAD sebelum memindahkan konfigurasi dan profil. Jangan menyalin state.json lintas baseline. Pertahankan instalasi lama untuk pemulihan. Jangan gunakan git clean atau reset pada instalasi aktif.

## Cadangan dan uji

Hentikan SAAD sebelum menyalin profil Chrome. Simpan dump khusus saad_whatsapp, .env, .saad-sessions dan status rilis secara terenkripsi di luar Git. Uji restore terpisah tanpa mengaktifkan pengiriman. Jangan pernah menautkan dua salinan profil yang sama. Jika ada kebocoran, keluarkan perangkat dari WhatsApp, cabut kunci dan ganti kata sandi.

Gunakan npm run check. Saat port 15053 kosong, jalankan npm run test:releases. Uji ini membuat repo sementara tanpa akses WhatsApp. Untuk uji API, siapkan database uji sekali dengan npm run setup -- --test dan variabel MYSQL_PWD seperti di atas, lalu npm run start:test dan npm test di terminal lain. Uji API mengubah kunci dan pesan hanya di database uji. Jangan gunakan data riil di lingkungan uji.
