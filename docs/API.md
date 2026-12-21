# REST API v1 untuk aplikasi backend

Impor [OpenAPI](https://wa.appsaad.site/openapi.json) ke Postman atau generator klien. Gunakan `https://wa.appsaad.site/api/v1` dari backend mana pun. Jangan kirim token melalui HTTP biasa. Jika memakai klien Python bawaan dari server lain, set `SAAD_HTTPS=1`.

1. Daftarkan setiap sistem di Aplikasi, batasi perangkatnya, lalu buat kunci di Integrasi API → Kelola API. Simpan sebagai `SAAD_API_KEY` di backend masing-masing.
2. Untuk backend di VPS yang sama, koneksi lokal `http://127.0.0.1:5053/api/v1` juga tersedia.
3. Periksa kunci dengan `GET /api/v1/devices` atau fungsi Python `devices()`. Respons hanya berisi `id`, `name`, dan `online` untuk perangkat aplikasi. HTTP 401 menandakan kunci salah atau dicabut. Tes ini tidak mengirim WhatsApp.
4. Simpan transaksi bisnis dan UUID notifikasi dahulu. Simpan ID pekerjaan sesudah HTTP 202. Pisahkan status notifikasi dari status transaksi.

Uji HTTPS tanpa pengiriman dari backend yang sudah memiliki variabel lingkungan kunci:

```sh
curl -fsS -H "Authorization: Bearer $SAAD_API_KEY" https://wa.appsaad.site/api/v1/devices
```

Alternatif tunnel dari mesin backend lain dengan akun yang sudah disiapkan:

```sh
ssh -NT -o ExitOnForwardFailure=yes -o StrictHostKeyChecking=yes -L 127.0.0.1:5053:127.0.0.1:5053 pengguna@host-privat
```

Jika port lokal sibuk, ubah port pertama dan set `SAAD_LOCAL_PORT` untuk klien Python. Klien mempertahankan Host yang diperiksa gateway. Jalankan `python3 -c 'from integrations.saad_client import health; print(health())'` dari akar proyek untuk memeriksa koneksi saja.

Jangan masukkan kunci ke JavaScript browser, log, atau URL. Pilih ID perangkat yang ditampilkan dan sudah online. Kirim JSON tanpa header Origin. Cookie admin tidak berlaku untuk API ini.

## Antrekan pesan

Contoh HTTP berikut hanya menunjukkan format. Jika diisi dengan kunci dan nomor valid, permintaan memicu pengiriman nyata.

```http
POST /api/v1/messages HTTP/1.1
Host: 127.0.0.1:5053
Authorization: Bearer <SAAD_API_KEY>
Content-Type: application/json

{"device":1,"key":"462a93e1-bfa0-4eff-bd4e-5766c872cdda","to":"628xxxxxxxxx","message":"Mohon periksa pemberitahuan di aplikasi."}
```

Ganti nomor dengan 8–15 digit internasional. Isi pesan 1–500 karakter. Simpan UUID unik per kejadian. Mengulang UUID dengan data yang sama pada aplikasi yang sama mengembalikan pekerjaan lama. Respons 202 misalnya `{"id":42,"status":"queued"}`.

## Periksa status

```http
GET /api/v1/messages/42 HTTP/1.1
Host: 127.0.0.1:5053
Authorization: Bearer <SAAD_API_KEY>
```

Respons 200 misalnya `{"id":42,"status":"sent","reason":null}`. Status sent hanya membuktikan WhatsApp Web mengembalikan ID. Jangan mengirim ulang otomatis saat unknown. Periksa ponsel terlebih dahulu.

| HTTP | Tindakan |
|---|---|
| 400, 413 | Periksa JSON, UUID, nomor, dan ukuran |
| 401 | Periksa kunci aktif |
| 403 | Periksa pemetaan perangkat atau header Origin |
| 404 | Pastikan ID milik aplikasi tersebut |
| 409 | Periksa sesi dan kecocokan UUID dengan isi sebelumnya |
| 429 | Tunggu jendela batas 15 pesan per menit per perangkat |
| 503 atau koneksi putus | Periksa /healthz lalu ulangi dengan UUID yang sama |

Klien [Python](../integrations/saad_client.py) menyediakan enqueue dan status. Simpan SAAD_API_KEY di lingkungan backend pemanggil. Kunci aplikasi terpisah dari kata sandi administrator. Rotasi kunci membatalkan kunci lama, tanpa membatalkan pekerjaan yang telah diterima.
