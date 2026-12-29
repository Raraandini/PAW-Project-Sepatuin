# Sepatuin

**Sepatuin** adalah aplikasi web e-commerce katalog sepatu B2C yang dirancang untuk mempercepat dan mempermudah calon pembeli dalam mencari informasi produk. Aplikasi ini menggabungkan katalog produk sepatu dengan asisten virtual AI berbasis Google Gemini untuk menjawab pertanyaan seputar kategori, harga, ketersediaan ukuran, perbandingan produk, hingga panduan pembelian secara instan. Pembeli dapat memesan sepatu langsung dari halaman utama, dan admin menerima notifikasi pesanan serta komentar baru melalui bot Telegram.

## Fitur Utama (Berdasarkan PRD & Implementasi)

- **Pencarian & Layanan Informasi via Chatbot AI (`F-01`):** Widget chatbot interaktif di pojok kanan bawah halaman yang menggunakan Google Gemini API untuk menjawab pertanyaan seputar daftar kategori sepatu, harga produk, ketersediaan ukuran/stok, panduan alur transaksi, serta tips perawatan sepatu.
- **Perbandingan Produk (`F-02`):** Membantu pengguna membandingkan spesifikasi, harga, dan ketersediaan ukuran antarproduk sepatu yang dipilih.
- **Komentar / Ulasan Produk (`F-03`):** Memungkinkan pengguna menambah, melihat, dan menghapus ulasan pengalaman terhadap produk sepatu. **Wajib login/daftar akun** sebelum boleh berkomentar atau memberi bintang rating — nama pengomentar diambil dari akun yang sedang login. Komentar hanya bisa dihapus oleh **pemiliknya** atau **admin** (moderasi komentar spam).
- **Manajemen Katalog Produk (CRUD):** Pengelolaan data produk dan kategori sepatu melalui REST API dan tampilan halaman web berbasis EJS.
- **Login, Register & Role Admin (`F-04`):** Pengunjung wajib punya akun untuk masuk (halaman `/register` bila belum punya). Ada role `user` dan `admin` — hanya **admin** yang bisa menambah, mengedit, dan menghapus produk sepatu lewat section "Manajemen Produk" di halaman utama. Akun admin dibuat otomatis saat server start dari `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env`.
- **Pemesanan Sepatu (`US-04`, `M-02`):** Tombol **Beli** pada kartu produk untuk memilih ukuran dan jumlah, lalu membuat pesanan (**wajib login**). Ukuran dan stok dicek, stok dikurangi dalam satu transaksi database, dan pesanan mendapat kode `SPT-xxxx`. Pembayaran tidak diproses karena termasuk *out of scope* PRD.
- **Integrasi Telegram Bot:** Notifikasi otomatis ke admin setiap ada pesanan atau komentar baru, serta command khusus admin `/stok` dan `/pesanan` yang membaca data langsung dari database. Bot menerima pesan dengan Long Polling.
- **Validasi Input & Logging:** Pemeriksaan pesan chatbot (`validateChatInput`) agar mampu menangani input kosong atau tidak valid, serta pencatatan request terstruktur JSON (`logger`) dengan `X-Request-Id` dan `response_time_ms` tanpa mencatat data sensitif. Chatbot juga menolak pertanyaan di luar konteks, mendeteksi prompt injection, dan tidak meminta data pribadi. Input lain dibersihkan oleh `sanitizeBody`, dan header keamanan dipasang oleh `securityHeaders`.
- **Performance Monitoring & Load Testing:** Endpoint `GET /health`, `GET /ready` (cek koneksi MySQL), dan `GET /api/metrics` (total request, error 5xx, persentil latensi `p50`/`p95`/`p99`, serta penggunaan memori), ditambah script uji beban HTTP (`scripts/load-test.js`).
- **Automated Testing & Code Coverage:** Pengujian unit dan integrasi otomatis menggunakan Vitest (22 file uji, 193 kasus uji).

## Teknologi

- [Node.js](https://nodejs.org/) dan [Express](https://expressjs.com/)
- [MySql2](https://www.npmjs.com/package/mysql2)
- [Sequelize](https://sequelize.org/)
- [EJS](https://ejs.co/) sebagai view engine
- [Google Gemini AI](https://ai.google.dev/)
- [Bootstrap 5](https://getbootstrap.com/) via CDN untuk styling
- [Telegram Bot API](https://core.telegram.org/bots/api) untuk notifikasi dan command admin
- [Vitest](https://vitest.dev/) untuk unit & integration testing

## Struktur Proyek

```text
PAW-Project-Sepatuin/
├── app.js                      # Aplikasi Express: view engine, middleware, routes
├── server.js                   # Entry point: inisialisasi database, admin, listen, bot
├── bot/
│   ├── bot.js                  # Long polling Telegram
│   └── commands/               # Command bot dipisah per file
│       ├── index.js            # Router command & pengecekan admin
│       ├── pesanan.js          # Command /pesanan
│       ├── start.js            # Command /start
│       └── stok.js             # Command /stok
├── config/
│   ├── auth.js                 # Secret & masa berlaku JWT
│   ├── config.js               # Konfigurasi aplikasi (port, nama, Chatbase)
│   ├── db.js                   # Koneksi Sequelize ke MySQL
│   ├── env.js                  # Memuat .env sekali untuk semua config
│   ├── gemini.js               # Konfigurasi Gemini API
│   ├── initDb.js               # Inisialisasi database & sinkronisasi tabel
│   └── telegram.js             # Konfigurasi Telegram Bot
├── controllers/
│   ├── authController.js
│   ├── chatController.js
│   ├── halamanController.js
│   ├── komentarController.js
│   ├── monitoringController.js # Endpoint /health, /ready, /api/metrics
│   ├── pesananController.js
│   ├── produkController.js
│   └── statusController.js
├── middlewares/
│   ├── authMiddleware.js
│   ├── errorHandler.js         # Handler 404 & error terakhir
│   ├── logger.js               # Request tracing (X-Request-Id), log JSON, log fitur ke logs/
│   ├── sanitizeBody.js
│   ├── securityHeaders.js
│   └── validateChatInput.js
├── models/
│   ├── index.js                # Relasi & ekspor seluruh model Sequelize
│   ├── kategori.js             # Definisi tabel kategori
│   ├── komentar.js             # Definisi tabel komentar
│   ├── komentarModel.js        # Query CRUD komentar
│   ├── pesanan.js              # Definisi tabel pesanan
│   ├── pesananModel.js         # Query & transaksi pesanan
│   ├── produk.js               # Definisi tabel produk
│   ├── produkModel.js          # Query CRUD produk
│   └── userModel.js            # Definisi tabel users
├── public/
│   ├── css/                    # auth.css, homepage.css, style.css
│   └── js/                     # chatbase.js, footer.js, homepage.js, login.js, register.js
├── routes/
│   ├── apiRoutes.js
│   ├── authRoutes.js
│   ├── chatRoutes.js
│   └── webRoutes.js
├── scripts/
│   ├── cek-db.js               # Cek koneksi database (npm run db:cek)
│   ├── evaluasi-ai.js
│   ├── load-test.js            # Uji beban HTTP (npm run test:load)
│   └── simulasi-kuota-habis.js
├── seeders/
│   ├── index.js                # Kumpulan seeder
│   ├── seedAdmin.js            # Seeder akun admin dari .env
│   └── seedData.js             # Seeder data awal kategori & produk
├── services/
│   ├── authService.js          # Validasi akun, hash password, JWT
│   ├── geminiService.js        # Komunikasi ke Gemini API
│   ├── komentarService.js      # Validasi & hak hapus komentar
│   ├── metricsService.js       # Metrik performa (p50/p95/p99, 5xx, memori)
│   ├── pesananService.js       # Validasi input pesanan
│   ├── produkService.js        # Validasi produk + teks katalog
│   └── telegramService.js      # Kirim pesan & notifikasi Telegram
├── tests/
│   ├── fixtures/
│   ├── integration/
│   ├── keamanan/
│   ├── setup/
│   └── unit/
├── tugas/                      # Laporan tugas week11 sampai week15
├── utils/
│   ├── appError.js             # Error dengan status HTTP (AppError)
│   ├── formatRupiah.js
│   └── httpHelper.js           # parseId, sendError, handleError
├── views/
│   ├── partials/               # head, navbar, footer, chatbot
│   ├── 404.ejs
│   ├── homepage.ejs
│   ├── info-jurnal.ejs
│   ├── login.ejs
│   └── register.ejs
├── logs/                       # Dibuat otomatis oleh logger (tidak di-commit)
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── vitest.config.js
```

`server.js` adalah entry point: menyiapkan database (`config/initDb.js`), akun admin (`seeders/seedAdmin.js`), menjalankan `app.listen`, lalu menyalakan bot Telegram. `app.js` hanya merangkai aplikasi Express: view engine EJS, variabel view, middleware (`logger`, `securityHeaders`, `express.json()`, `express.urlencoded()`, `cookieParser`, `attachUser`, `express.static` untuk folder `public`), lalu mendaftarkan route auth, chat, API, halaman web, serta handler 404 & error.

## Arsitektur MVC

| Layer | Lokasi | Tanggung jawab |
| ----- | ------ | -------------- |
| Model | `models/` | Definisi tabel Sequelize per file, relasi (`models/index.js`), query, transaksi stok |
| Seeder | `seeders/` | Pengisian data awal kategori, produk, dan akun admin |
| View | `views/`, `public/` | Tampilan EJS + assets statis (CSS/JS dipisah ke `public/`) |
| Controller | `controllers/`, `routes/` | Menerima request, memanggil Service/Model, mengirim response |
| Service | `services/` | Logika bisnis: validasi, autentikasi, notifikasi Telegram, AI |
| Middleware | `middlewares/` | Auth, sanitasi body, validasi chat, logging, keamanan, error handler |
| Config & Utils | `config/`, `utils/` | Konfigurasi env, koneksi & inisialisasi DB (`config/initDb.js`), helper bersama (`AppError`, response HTTP, format Rupiah) |

Alur request: `routes` → `middlewares` → `controller` → `service`/`model` → response JSON atau render EJS. Seluruh script client berada di `public/js/` dan data halaman dikirim lewat atribut `data-*` pada tag `<script src="...">`, tanpa inline script di dalam file EJS.

## Persiapan

Pastikan sudah terpasang:

- Node.js (disarankan versi LTS)
- MySQL / MariaDB(buat yg di linux) / Laragon(buat yg di windows)
- npm

## Menjalankan Aplikasi

1. Buat database:

   ```sql
   CREATE DATABASE sepatuin_db;
   ```

2. Buat file `.env` dari `.env.example` dan sesuaikan kredensial database, `GEMINI_API_KEY`, `JWT_SECRET`, serta akun admin (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Untuk bot Telegram, isi `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` (opsional, lihat bagian **Bot Telegram**). File `.env` tidak boleh di-commit.

3. Install dependency dan jalankan server:

   ```bash
   npm install
   npm run dev
   ```
   atau `npm start` bila `npm run dev` tidak berhasil.

4. Buka aplikasi di browser:

   ```text
   http://localhost:3000
   ```

Tabel `kategori`, `produk`, `komentar`, `pesanan`, dan `users` dibuat otomatis saat server pertama kali berjalan, termasuk data produk awal dan akun admin.

## Menjalankan Pengujian

```bash
npm test                  # semua tes (unit, integration, keamanan)
npm run test:unit         # unit test
npm run test:integration  # integration test
npm run test:coverage     # code coverage
npm run test:load         # uji beban HTTP (pastikan server sedang berjalan)
```

Contoh menjalankan uji beban dengan konfigurasi kustom:

```bash
node scripts/load-test.js --target=http://localhost:3000 --requests=200 --concurrency=20 --endpoints=/health,/,/ready,/api/produk
```

Hasil dokumentasi pengujian dan code coverage tersedia pada [`tugas/week11-tugas.md`](./tugas/week11-tugas.md). Laporan minggu berikutnya: [keamanan (week 12)](./tugas/week12-tugas.md), [evaluasi AI (week 13)](./tugas/week13-tugas.md), [integrasi Telegram (week 14)](./tugas/week14-tugas.md), serta [review kode, refactoring, monitoring & load testing (week 15)](./tugas/week15-tugas.md).

## Route Halaman & API

| Method | Route                      | Halaman / Aksi                                              |
| ------ | -------------------------- | ----------------------------------------------------------- |
| GET    | `/`                        | Laman utama (`homepage.ejs`)                                |
| GET    | `/info-jurnal`             | Halaman informasi jurnal (`info-jurnal.ejs`)                |
| GET    | `/login`                   | Halaman login (`login.ejs`)                                 |
| GET    | `/register`                | Halaman daftar akun (`register.ejs`)                        |
| POST   | `/api/auth/register`       | Membuat akun baru (role `user`)                             |
| POST   | `/api/auth/login`          | Login, mengirim cookie `token` (JWT, httpOnly)              |
| POST   | `/api/auth/logout`         | Logout dan menghapus cookie `token`                         |
| GET    | `/health`                  | Memeriksa kesehatan proses aplikasi                         |
| GET    | `/ready`                   | Memeriksa kesiapan aplikasi & koneksi database MySQL        |
| GET    | `/api/status`              | Mengecek status server / API                                |
| GET    | `/api/metrics`             | Ringkasan metrik performa (total request, p50/p95/p99, 5xx, memori) |
| GET    | `/api/produk`              | Menampilkan seluruh data produk dari database               |
| GET    | `/api/produk/search?q=`    | Mencari produk berdasarkan nama, label, ukuran, atau kategori |
| GET    | `/api/produk/:id`          | Mengambil detail satu data produk berdasarkan ID            |
| POST   | `/api/produk`              | Menambah produk — **wajib login sebagai admin**             |
| PUT    | `/api/produk/:id`          | Memperbarui produk — **wajib login sebagai admin**          |
| DELETE | `/api/produk/:id`          | Menghapus produk — **wajib login sebagai admin**            |
| GET    | `/api/produk/:id/komentar` | Menampilkan daftar komentar berdasarkan ID produk           |
| POST   | `/api/produk/:id/komentar` | Menambah komentar/rating — **wajib login** (nama dari akun)  |
| DELETE | `/api/komentar/:id`        | Menghapus komentar — **wajib login**, hanya pemilik atau admin |
| POST   | `/api/pesanan`             | Membuat pesanan dan mengurangi stok — **wajib login**        |
| POST   | `/api/chat`                | Mengirim pesan ke chatbot AI Gemini dan menerima balasan    |

## Bot Telegram

1. Buat bot lewat [@BotFather](https://t.me/BotFather) dengan `/newbot`, lalu salin token ke `TELEGRAM_BOT_TOKEN` di `.env`.
2. Jalankan server, kirim `/start` ke bot, lalu salin Chat ID yang dibalas bot ke `TELEGRAM_CHAT_ID`.
3. Restart server. Bot berjalan dengan Long Polling, jadi tidak butuh webhook atau domain publik.

| Command / Event | Keterangan |
| --------------- | ---------- |
| Pesanan baru    | Notifikasi otomatis ke admin: nomor pesanan, pelanggan, produk, ukuran, jumlah, total, sisa stok |
| Komentar baru   | Notifikasi otomatis ke admin: produk, nama, rating, isi komentar |
| `/start`        | Daftar perintah (admin) atau Chat ID pengirim (selain admin) |
| `/stok`         | Stok terbaru semua produk dari database — **khusus admin** |
| `/pesanan`      | 5 pesanan terbaru dari database — **khusus admin** |

Satu token hanya boleh dipakai oleh satu server yang sedang polling, jadi setiap anggota yang menjalankan project di laptopnya sebaiknya memakai bot sendiri. Jangan pernah meng-commit token bot.

UML
1. Class Diagram <img width="3576" height="1301" alt="01_Class_Diagram" src="https://github.com/user-attachments/assets/8ac7dfcd-3949-43d2-abc9-766e4849672a" />
2. Componen Diagram <img width="5669" height="1071" alt="02_Component_Diagram" src="https://github.com/user-attachments/assets/c65ef859-153f-47d7-9572-316a92591a61" />
3. Package diagram <img width="2601" height="2148" alt="03_Package_Diagram" src="https://github.com/user-attachments/assets/c86518da-8bf2-4833-80e3-29b020ecfccd" />
4. Deployment diagram <img width="2751" height="1316" alt="04_Deployment_Diagram" src="https://github.com/user-attachments/assets/c2c892b1-c2c4-4882-8650-95cfdddee1a2" />
5. Use Case Diagram <img width="2005" height="2181" alt="05_Use_Case_Diagram" src="https://github.com/user-attachments/assets/af2ce6e2-3e58-4a96-ac9e-f0d10b9c6057" />
6. Activity Diagram <img width="1471" height="3322" alt="06_Activity_Diagram" src="https://github.com/user-attachments/assets/806452e1-660c-4547-bc0a-db0412db1aec" />
7. Sequence Diagram Aplikasi <img width="4026" height="418" alt="07_Sequence_Diagram_Aplikasi" src="https://github.com/user-attachments/assets/c60040fe-f649-4725-8788-61834a847fe3" />
8. Sequence Diagram Penguji <img width="4294" height="539" alt="08_Sequence_Diagram_Pengujian" src="https://github.com/user-attachments/assets/820a9fce-5116-409f-9dae-8b96f356c287" />
9. State Diagram <img width="1521" height="1884" alt="09_State_Diagram" src="https://github.com/user-attachments/assets/37fa5172-4a08-4509-9887-e8e984105256" />

