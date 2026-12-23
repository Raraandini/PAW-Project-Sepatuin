# Laporan: Integrasi Telegram pada Aplikasi Web (Pertemuan 14)

## 1. Identitas

| Nama | NIM | Kelas |
|---|---|---|
| Yusar Muhammad Fakhri | 20250140127 | C |
| Muhammad Zidan Fathun Najja | 20250140142 | C |
| Ally Cahhyo Virmansyah | 20250140147 | C |
| Ahmad Fitri Riadi Rizki | 20250140130 | C |
| Rara Andini Batrisyia | 20240140152 | C |
| Miftahul Jannah | 20240140191 | C |
| Beby Ayu Verananda | 20240140246 | C |

- **Repository:** https://github.com/Raraandini/PAW-Project-Sepatuin
- **Tanggal pengujian:** 23 Desember 2026
- **Bot Telegram:** Sepatuin Admin (`@sepatuin_kel4_bot`)
- **Mekanisme penerimaan update:** Long Polling (`getUpdates`)

## 2. Ringkasan Integrasi

Sebelumnya Sepatuin belum memiliki fitur pesanan. Tombol "Tambah ke keranjang" hanya berupa tampilan. Padahal PRD Sepatuin menyebut metrik waktu checkout (M-02), panduan menuju halaman pembelian (US-04 dan scope nomor 5), serta risiko stok habis saat pembeli memesan. Karena itu, minggu ini fitur pesanan dibuat terlebih dahulu sebagai proses bisnis yang menghasilkan perubahan data, lalu dihubungkan dengan Telegram.

| Kebutuhan tugas | Implementasi di Sepatuin |
|---|---|
| Notifikasi dari proses bisnis | Pesanan baru dari web, dikirim ke admin setelah pesanan tersimpan dan stok berkurang |
| Notifikasi tambahan | Komentar dan rating baru (fitur F-03 pada PRD) |
| Command yang mengambil data aplikasi | `/stok` (stok dari database) dan `/pesanan` (5 pesanan terbaru) |
| Command khusus admin | `/stok` dan `/pesanan` hanya dijawab untuk Chat ID admin |
| Long Polling | `bot/bot.js` memanggil `getUpdates` berulang kali, dengan pengaman agar hanya ada satu polling |
| DRY | Service yang dipakai bersama oleh beberapa bagian aplikasi (lihat bagian 4) |

Pembayaran tidak dibuat, karena termasuk *out of scope* pada PRD.

### Alur pesanan

```text
Pembeli login -> klik "Beli" -> pilih ukuran dan jumlah -> "Pesan sekarang"
    -> POST /api/pesanan (wajib login)
    -> pesananModel: cek ukuran dan stok, kurangi stok, simpan pesanan (satu transaksi)
    -> respons 201 ke pembeli
    -> telegram.service: kirim notifikasi PESANAN BARU ke admin
```

Notifikasi dikirim setelah respons diberikan, sehingga pembeli tidak menunggu Telegram. Kegagalan pengiriman hanya dicatat di log server dan tidak membatalkan pesanan.

## 3. Pembuatan Bot

Bot dibuat melalui @BotFather (akun resmi bercentang biru) dengan perintah `/newbot`. Nama bot **Sepatuin Admin**, username **@sepatuin_kel4_bot**.

![Pembuatan bot di BotFather](week14-botfather.png)

Token pada gambar sudah ditutup. Chat ID admin didapat dengan mengirim `/start` ke bot sebelum `TELEGRAM_CHAT_ID` diisi. Bot lalu membalas Chat ID pengirim.

## 4. Konfigurasi dan Struktur Kode

### Environment

Kredensial disimpan di file `.env`, yang sudah tercantum di `.gitignore`, sehingga tidak ikut terunggah ke GitHub. Nilai contohnya ada di `.env.example`:

```env
TELEGRAM_BOT_TOKEN=[ganti masing2]
TELEGRAM_CHAT_ID=
```

| Variabel | Fungsi |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Token dari BotFather untuk mengakses Telegram Bot API |
| `TELEGRAM_CHAT_ID` | Chat ID admin, tujuan notifikasi sekaligus penanda siapa yang boleh memakai command admin |

Jika token kosong, bot tidak dijalankan dan web tetap berjalan normal. Token tidak pernah ditulis ke log.

### File baru

| File | Fungsi |
|---|---|
| `config/telegram.js` | Membaca token dan Chat ID dari `.env` |
| `services/telegram.service.js` | Mengirim pesan ke Telegram Bot API dan menyusun notifikasi pesanan dan komentar |
| `services/produk.service.js` | Menyusun teks katalog produk dari database |
| `models/pesananModel.js` | Membuat pesanan dalam satu transaksi (kunci baris produk, cek ukuran dan stok, kurangi stok, beri kode `SPT-xxxx`) |
| `controllers/pesananController.js` | Validasi input, menyimpan pesanan, lalu memicu notifikasi |
| `bot/commands.js` | Daftar command `/start`, `/stok`, `/pesanan` dan pembatasan admin |
| `bot/bot.js` | Long polling, meneruskan pesan ke handler command |

File lama yang diubah: `models/db_model.js` (tabel `pesanan`), `routes/apiRoutes.js` (`POST /api/pesanan`), `views/homepage.ejs` (tombol dan form Beli), `controllers/komentarController.js` (notifikasi komentar), `services/gemini.service.js` (memakai katalog bersama), dan `app.js` (menjalankan bot).

### Penerapan DRY

| Service bersama | Dipakai oleh |
|---|---|
| `produk.service.buatTeksKatalog()` | System instruction chatbot Gemini dan command `/stok` |
| `telegram.service.kirimPesan()` | Notifikasi pesanan, notifikasi komentar, dan balasan semua command |
| `telegram.service.kirimKeAdmin()` | Notifikasi pesanan dan komentar (penanganan gagal ditulis sekali) |
| `utils/formatRupiah` | Halaman web, notifikasi, `/stok`, dan `/pesanan` |

Karena chatbot web dan `/stok` memakai sumber data yang sama, keduanya selalu menampilkan stok yang sama.

### Long Polling

`bot/bot.js` memanggil `getUpdates` dengan `timeout` 30 detik. Telegram menahan permintaan sampai ada pesan baru atau waktu habis, lalu bot langsung meminta lagi. Nilai `offset` dinaikkan setelah setiap pesan diproses agar pesan yang sama tidak dibalas dua kali. Variabel `sedangPolling` mencegah dua polling berjalan bersamaan dalam satu proses. Jika koneksi gagal, bot mencoba lagi setiap 5 detik. Jika token ditolak (HTTP 401), polling dihentikan.

## 5. Notifikasi

### Pesanan

Pembeli memilih ukuran 42 dan jumlah 2 untuk Urban Runner X1. Total dihitung otomatis.

![Form beli](week14-web-beli.png)

Pesanan tersimpan dengan kode SPT-0001, dan stok Urban Runner X1 berkurang dari 12 menjadi 10.

![Pesanan berhasil dibuat](week14-web-berhasil.png)

Untuk pesanan kedua (SPT-0002, Classic White Sneaker ukuran 40), admin menerima notifikasi otomatis berisi nomor pesanan, nama pelanggan, produk, ukuran, jumlah, total, dan sisa stok.

![Notifikasi pesanan baru](week14-notif-pesanan.png)

Jika sisa stok 3 atau kurang, notifikasi menambahkan baris "Perhatian: stok hampir habis".

### Komentar

![Komentar dikirim di web](week14-web-komentar.png)

![Notifikasi komentar baru](week14-notif-komentar.png)

## 6. Bot Command

Balasan `/start` untuk admin terlihat pada screenshot notifikasi pesanan di atas. Untuk Chat ID selain admin, `/start` hanya menampilkan Chat ID pengirim.

`/stok` menampilkan stok terbaru dari database. Urban Runner X1 tercatat 10 dan Classic White Sneaker 7, sesuai dengan dua pesanan yang dibuat sebelumnya.

![Command stok](week14-cmd-stok.png)

`/pesanan` menampilkan pesanan terbaru dari database.

![Command pesanan](week14-cmd-pesanan.png)

## 7. Pengujian

### Pengujian manual

| No | Skenario | Hasil yang diharapkan | Hasil |
|---|---|---|---|
| 1 | Klik "Beli" sebelum login | Diminta login dulu | Sesuai |
| 2 | Buat pesanan SPT-0001 lewat web | Respons 201, stok 12 menjadi 10 | Sesuai |
| 3 | Buat pesanan SPT-0002 | Notifikasi PESANAN BARU masuk ke admin | Sesuai |
| 4 | Notifikasi gagal terkirim (koneksi ke Telegram terputus) | Pesanan tetap tersimpan dan web tetap berjalan | Sesuai, lihat bagian Kendala |
| 5 | `/start` dari admin | Menampilkan daftar perintah | Sesuai |
| 6 | `/start` sebelum Chat ID diisi | Menampilkan Chat ID pengirim | Sesuai |
| 7 | `/stok` setelah dua pesanan | Stok sudah berkurang | Sesuai |
| 8 | `/pesanan` | Menampilkan SPT-0002 dan SPT-0001 | Sesuai |
| 9 | Kirim komentar di web | Notifikasi KOMENTAR BARU masuk ke admin | Sesuai |
| 10 | Tanya chatbot web "Bagaimana cara membeli Urban Runner X1?" | Mengarahkan ke tombol Beli | Sesuai |

### Pengujian otomatis

Tes baru ada di `tests/integration/telegram.test.js`, `tests/integration/pesanan.test.js`, dan `tests/unit/models/pesananModel.test.js`. Yang diuji antara lain: notifikasi hanya dikirim setelah proses berhasil, pesanan dan komentar tetap berhasil saat Telegram menolak atau jaringan terputus, `/stok` dan `/pesanan` ditolak untuk selain admin, pesanan wajib login, validasi ukuran dan jumlah, stok tidak cukup, serta token tidak muncul di log. Saat pengujian, Telegram disimulasikan sehingga tidak ada pesan sungguhan yang terkirim.

![Hasil npm test](week14-npm-test.png)

Seluruh 183 tes pada 21 file lulus.

## 8. Kendala dan Analisis

| Kendala | Penyebab | Penanganan |
|---|---|---|
| Notifikasi SPT-0001 gagal dengan pesan `fetch failed` | Koneksi laptop ke `api.telegram.org` terputus sesaat | Pesanan tetap tersimpan (HTTP 201) dan polling tersambung kembali otomatis. Notifikasi yang gagal tidak dikirim ulang. Usulan: simpan notifikasi gagal dan kirim ulang secara berkala |
| Token bot sempat terlihat di luar `.env` | Screenshot BotFather diambil sebelum token ditutup | Token lama dicabut dengan `/revoke` di BotFather dan diganti token baru di `.env`. Screenshot laporan memakai versi yang token-nya ditutup |
| Satu token hanya boleh dipakai satu polling | Telegram menolak dua `getUpdates` bersamaan (HTTP 409) | Setiap anggota kelompok memakai bot dan Chat ID masing-masing saat mencoba di laptopnya |
| Admin hanya satu Chat ID | `TELEGRAM_CHAT_ID` berisi satu nilai | Cukup untuk tugas. Usulan: dukung beberapa Chat ID admin |

![Notifikasi gagal, pesanan tetap berhasil](week14-notif-gagal.png)

## 9. Kesimpulan

Telegram Bot sudah terhubung dengan proses bisnis Sepatuin. Setiap pesanan dan komentar yang berhasil disimpan memicu notifikasi otomatis ke admin, dan admin dapat memeriksa stok serta pesanan terbaru langsung dari database melalui `/stok` dan `/pesanan`. Bot menerima pesan dengan Long Polling sehingga dapat berjalan di localhost tanpa webhook. Kegagalan Telegram tidak menggagalkan pesanan, dan logika katalog serta pengiriman pesan ditulis sekali lalu dipakai bersama sesuai prinsip DRY.