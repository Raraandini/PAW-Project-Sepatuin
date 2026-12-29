# Laporan: Code Review, Refactoring, Performance Monitoring, Load Testing, dan Dokumentasi (Pertemuan 15)

## 1. Identitas Project dan Deskripsi Aplikasi

### Identitas Kelompok

| Nama | NIM | Kelas |
|---|---|---|
| Yusar Muhammad Fakhri | 20250140127 | C |
| Muhammad Zidan Fathun Najja | 20250140142 | C |
| Ally Cahhyo Virmansyah | 20250140147 | C |
| Ahmad Fitri Riadi Rizki | 20250140130 | C |
| Rara Andini Batrisyia | 20240140152 | C |
| Miftahul Jannah | 20240140191 | C |
| Beby Ayu Verananda | 20240140246 | C |

- **Nama Aplikasi:** Sepatuin
- **Repository:** https://github.com/Raraandini/PAW-Project-Sepatuin
- **Tanggal Pengujian:** 29 Desember 2026

### Deskripsi Singkat & Fungsi Utama

**Sepatuin** adalah aplikasi web e-commerce katalog sepatu B2C berbasis arsitektur MVC yang dirancang untuk memudahkan calon pembeli mencari informasi produk, membandingkan sepatu, membaca/menulis ulasan, dan melakukan pemesanan langsung.

**Fitur Utama:**
- **Katalog & Pencarian Sepatu:** Menampilkan daftar sepatu beserta pencarian berdasarkan nama, kategori, ukuran, atau label.
- **Chatbot Asisten AI (Google Gemini):** Menjawab pertanyaan stok, ukuran, harga, perbandingan produk, dan panduan transaksi secara real-time berdasarkan data database.
- **Perbandingan Produk:** Membandingkan dua produk sepatu berdampingan.
- **Komentar & Rating Produk:** Menambah, melihat, dan menghapus ulasan produk (wajib login; moderasi oleh pemilik/admin).
- **Pemesanan & Manajemen Produk (Auth + Role Admin):** Pemesanan dengan pengurangan stok atomik (transaksi Sequelize), serta CRUD produk khusus admin.
- **Integrasi Bot Telegram:** Notifikasi otomatis pesanan/komentar baru dan command admin (`/start`, `/stok`, `/pesanan`).
- **Performance Monitoring & Request Logging:** Endpoint `/health`, `/ready`, `/api/metrics`, header pelacakan `X-Request-Id`, dan log request terstruktur JSON.

**Teknologi yang Digunakan:**
- Node.js & Express.js
- MySQL / MariaDB dengan Sequelize ORM & `mysql2`
- EJS (View Engine) + Bootstrap 5
- JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`
- Google Gemini API & Telegram Bot API
- Vitest & Supertest untuk pengujian otomatis

### Tampilan Aplikasi

![Tampilan Utama Aplikasi Sepatuin](week14-web-beli.png)

---

## 2. Hasil Review Kode Bersama Asisten

Pada sesi review kode bersama asisten, dilakukan pemeriksaan terhadap struktur folder, pemisahan tanggung jawab file (*separation of concerns*), dan kebersihan file view. Berikut ringkasan temuan, rekomendasi, serta perubahan sebelum dan sesudah perbaikan:

| No | Bagian Kode yang Direview | Temuan & Rekomendasi Asisten | Kondisi Sebelum | Kondisi Sesudah |
|---|---|---|---|---|
| 1 | `bot/commands.js` | Seluruh command bot Telegram (`/start`, `/stok`, `/pesanan`) menumpuk dalam satu file. Disarankan dipisah per file agar mudah dirawat dan ditambah. | Satu file `bot/commands.js` berisi semua handler command. | Dipecah ke folder `bot/commands/`: `start.js`, `stok.js`, `pesanan.js`, dan `index.js` sebagai router command. |
| 2 | `models/db_model.js` (definisi model) | Definisi tabel `Kategori`, `Produk`, `Komentar`, dan `Pesanan` digabung dalam satu file besar (`287` baris). Disarankan dipisah per file untuk tiap model. | Semua definisi tabel berada di `models/db_model.js`. | Dipisah per file: `models/kategori.js`, `models/produk.js`, `models/komentar.js`, `models/pesanan.js`, `models/userModel.js`, dan relasi di `models/index.js`. |
| 3 | `models/db_model.js` (baris 193: `insertData`) & `models/seedAdmin.js` | Data awal (seeding) kategori dan produk masih tercampur di dalam file model database. Disarankan dipindahkan ke folder `seeders/`. | Fungsi `insertData()` berada di `models/db_model.js` baris 193 dan `seedAdmin.js` berada di `models/`. | Dipindahkan ke folder `seeders/`: `seeders/seedData.js`, `seeders/seedAdmin.js`, dan `seeders/index.js`. |
| 4 | `models/db_model.js` (`initDatabase`, `createTables`) | Logika inisialisasi database (`ensureDatabaseExists`, `createTables`, `initDatabase`) masih berada di folder `models/`. Disarankan dipindah ke folder `config/`. | `server.js` memanggil `initDatabase` dari `models/db_model.js`. | Dipindahkan ke `config/initDb.js`; `server.js` dan `scripts/evaluasi-ai.js` memanggil dari `config/initDb.js`. |
| 5 | `views/homepage.ejs` | Masih terdapat tag `<script id="pageData" type="application/json">` di dalam file view EJS. Disarankan memastikan seluruh JavaScript dipisahkan ke `public/js/`. | Data halaman ditulis dalam blok `<script id="pageData">` inline di `views/homepage.ejs`. | Blok `<script>` inline dihapus; data dikirim melalui atribut `data-page` pada `<script src="/js/homepage.js">` dan dibaca via `document.currentScript.dataset.page` di `public/js/homepage.js`. |

---

## 3. Minimal Dua Sesi Refactoring

### Sesi Refactoring 1: Pemisahan Layer Service, Entry Point App/Server, Config, dan Assets Publik
- **Bagian yang diperbaiki:**
  - Memisahkan logika bisnis dari `controllers/` ke folder `services/` (`authService.js`, `komentarService.js`, `pesananService.js`, `produkService.js`, `geminiService.js`, `telegramService.js`).
  - Memisahkan `app.js` (konfigurasi Express & routes) dari `server.js` (startup database, seeder admin, HTTP listen, dan bot Telegram), serta memindah handler error ke `middlewares/errorHandler.js`.
  - Memisahkan CSS dan JavaScript utama dari file `.ejs` ke `public/css/` dan `public/js/`.
  - Memusatkan pemuatan `.env` di `config/env.js` dan konfigurasi JWT di `config/auth.js`.
- **Alasan:** Sebelumnya controller terlalu gemuk karena mencampur validasi, aturan bisnis, dan respons HTTP; file view EJS mencapai lebih dari 1.000 baris karena bercampur CSS & JS; dan pengujian otomatis ikut memicu startup server karena `app.js` belum dipisah dari `server.js`.
- **Hasil perubahan:** Controller menjadi tipis dan mudah diuji; logika bisnis terpusat di service (menerapkan DRY); serta `app.js` dapat diimpor langsung oleh Supertest tanpa menjalankan port server.

### Sesi Refactoring 2: Modularisasi Bot Commands, Pemecahan Model DB per File, Pemisahan Seeder & `config/initDb.js`, serta Pembersihan View
- **Bagian yang diperbaiki:**
  - Memecah `bot/commands.js` menjadi `bot/commands/{index,start,stok,pesanan}.js`.
  - Menghapus `models/db_model.js` dan memecahnya menjadi `models/{kategori,produk,komentar,pesanan,index}.js`.
  - Memindahkan fungsi seeder `insertData()` (baris 193 `db_model.js`) dan `seedAdmin.js` ke folder `seeders/{seedData,seedAdmin,index}.js`.
  - Memindahkan inisialisasi database ke `config/initDb.js`.
  - Menghapus inline `<script id="pageData">` di `views/homepage.ejs` dan memindahkan pembacaannya ke `public/js/homepage.js` via `document.currentScript.dataset.page`.
- **Alasan:** Menindaklanjuti hasil review asisten agar setiap file memiliki satu tanggung jawab yang jelas (*Single Responsibility Principle*), memudahkan pemeliharaan skema database, dan memastikan folder `views/` bersih dari inline script.
- **Bukti perubahan kode (sebelum vs sesudah di `server.js`):**

```js
// Sebelum
const { initDatabase } = require('./models/db_model');
const User = require('./models/userModel');
const { ensureAdmin } = require('./models/seedAdmin');
```

```js
// Sesudah
const { initDatabase } = require('./config/initDb');
const { ensureAdmin } = require('./seeders/seedAdmin');
```

---

## 4. Hasil Pengujian Ulang Setelah Refactoring

Setelah kedua sesi refactoring dan penambahan fitur monitoring selesai, seluruh rangkaian pengujian otomatis dijalankan kembali menggunakan `npm test` (Vitest + Supertest), ditambah pemeriksaan startup server dan koneksi MySQL (`npm run db:cek`).

| Jenis Pengujian | Cakupan Fitur | Hasil |
|---|---|---|
| Unit Test (`tests/unit/`) | Controllers, Services (`geminiService`), Middlewares (`logger`, `sanitizeBody`, `validateChatInput`), Models (`produkModel`, `komentarModel`, `pesananModel`), Utils (`formatRupiah`) | **Lulus semua** |
| Integration Test (`tests/integration/`) | App & Web Routes, Auth (login/register/logout/RBAC), CRUD Produk, Komentar, Pesanan, Chatbot AI, Telegram Bot, Monitoring (`/health`, `/ready`, `/api/metrics`) | **Lulus semua** |
| Security Test (`tests/keamanan/xss.test.js`) | Proteksi XSS, sanitasi input, static check `textContent`, CSP & security headers | **Lulus semua** |
| Koneksi Database (`npm run db:cek`) | Autentikasi Sequelize ke MySQL lokal | **Berhasil terhubung** |

**Ringkasan Output `npm test`:**
- **Test Files:** `22 passed (22)`
- **Tests:** `193 passed (193)`
- **Error:** Tidak ditemukan error; seluruh fitur berjalan normal setelah refactoring.

---

## 5. Link Video End-to-End Testing

> **Tautan Video Pengujian:** https://umyac-my.sharepoint.com/:v:/g/personal/yusar_muhammad_ft25_mail_umy_ac_id/cQoOYZEda-VlT4XdIomIiD3cEgUDoESDLqOaj3r49100dfFYfQ?nav=eyJyZWZlcnJhbEluZm8iOnsicmVmZXJyYWxBcHAiOiJPbmVEcml2ZUZvckJ1c2luZXNzIiwicmVmZXJyYWxBcHBQbGF0Zm9ybSI6IldlYiIsInJlZmVycmFsTW9kZSI6InZpZXciLCJyZWZlcnJhbFZpZXciOiJNeUZpbGVzTGlua0NvcHkifX0

**Skenario yang ditampilkan dalam video E2E:**
1. Menjalankan server (`npm start`), pengecekan `/health`, `/ready`, dan `/api/metrics`.
2. Halaman beranda, pencarian sepatu, perbandingan produk, dan interaksi Chatbot AI Gemini (pertanyaan normal & di luar konteks).
3. Register & login akun user biasa (termasuk skenario gagal seperti password salah / akses CRUD admin ditolak).
4. Menambah & menghapus komentar/rating serta membuat pesanan sepatu (stok berkurang otomatis).
5. Login sebagai admin untuk CRUD produk pada bagian Manajemen Produk.

---

## 6. Konfigurasi dan Hasil Load Testing

Pengujian beban dilakukan terhadap server Sepatuin yang berjalan nyata melalui HTTP menggunakan script custom Node.js [`scripts/load-test.js`](../scripts/load-test.js) (`npm run test:load`).

### Konfigurasi Pengujian

```text
Target         : http://localhost:3000
Jumlah request : 200 per endpoint (total 800 request)
Concurrency    : 20
Timeout        : 5000 ms
Endpoint       : /health, /, /ready, /api/produk
```

### Tabel Hasil Load Testing

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
|---|---|---|---|---|---|
| `/health` | 25.36 ms | 65.29 ms | 75.28 ms | 526.89 | 200: 200 |
| `/` | 85.67 ms | 117.84 ms | 137.59 ms | 218.31 | 200: 200 |
| `/ready` | 14.70 ms | 18.99 ms | 21.56 ms | 1268.59 | 200: 200 |
| `/api/produk` | 31.59 ms | 38.52 ms | 40.94 ms | 605.56 | 200: 200 |

### Snapshot Metrik Server (`GET /api/metrics`) Setelah Pengujian

```json
{
  "total_requests": 807,
  "error_5xx": 0,
  "status_counts": {
    "200": 800,
    "304": 7
  },
  "latency_ms": {
    "p50": 14.97,
    "p95": 67.59,
    "p99": 109.89
  },
  "memory_mb": {
    "rss": 144.94,
    "heap_used": 37.5,
    "heap_total": 59.43,
    "external": 4.7
  },
  "uptime_seconds": 23,
  "timestamp": "2026-12-29T16:14:16.495Z"
}
```

*(Catatan: Terdapat 7 request tambahan berstatus `304 Not Modified` dari browser lokal yang mengakses halaman utama dan aset statis sebelum pengujian beban dimulai.)*

---

## 7. Analisis Log, Error, dan Kendala

### Contoh Request Log Terstruktur (JSON)

Setiap request otomatis mendapat header `X-Request-Id` dan dicatat oleh `middlewares/logger.js` dalam format JSON tanpa menyertakan query sensitif, password, token, maupun API key:

```json
{"timestamp":"2026-12-29T16:14:14.815Z","request_id":"req-0b067ce0","method":"GET","path":"/health","status":200,"response_time_ms":3.93}
{"timestamp":"2026-12-29T16:14:14.823Z","request_id":"req-bbfe8a18","method":"GET","path":"/health","status":200,"response_time_ms":5.91}
```

### Rekapitulasi Status & Error Load Testing

| Status | Jumlah | Keterangan |
|---|---|---|
| 200 OK | 800 | Seluruh 800 request uji beban berhasil diproses. |
| 4xx | 0 | Tidak ada client error. |
| 5xx | 0 | Tidak ada server error. |
| Timeout | 0 | Tidak ada request yang melewati batas waktu 5.000 ms. |
| Network Error | 0 | Seluruh koneksi ke server berhasil. |

### Analisis & Kendala

- **Status Pengujian HTTP:** Pengujian beban berjalan tanpa error (`0` error 4xx, `0` error 5xx, `0` timeout, `0` network error). Penggunaan memori tetap stabil di kisaran `heap_used: 37.5 MB` (`rss: 144.94 MB`).
- **Perbandingan Latensi antar Endpoint:** Endpoint `/` memiliki latensi lebih tinggi (`p50: 85.67 ms`, `p99: 137.59 ms`) dibanding `/ready` (`p50: 14.70 ms`) dan `/api/produk` (`p50: 31.59 ms`) karena `/` melakukan query database sekaligus rendering template EJS HTML yang lebih besar.
- **Catatan Log Aplikasi:** Pada log startup server sempat tercatat pesan `[TELEGRAM] Polling gagal: fetch failed` saat lingkungan lokal tidak dapat menjangkau server Telegram API. Mekanisme penanganan error pada `bot/bot.js` berhasil mencegah crash sehingga layanan HTTP utama tetap berjalan normal tanpa error 5xx.

---

## 8. Implementasi JSDoc

Dokumentasi kode menggunakan standar **JSDoc** (deskripsi fungsi, `@param`, dan `@returns`) telah diterapkan pada fungsi-fungsi inti aplikasi, yaitu:
- `models/produkModel.js`: `getAll`, `search`, `getById`, `create`, `update`, `remove`
- `services/metricsService.js`: `hitungPersentil`, `catatRequest`, `ambilRingkasan`, `resetMetrics`
- `controllers/monitoringController.js`: `getHealth`, `getReady`, `getMetrics`
- `middlewares/logger.js`: `buatRequestId`, `logger`
- `scripts/load-test.js`: `parseArgs`, `ujiEndpoint`

### Contoh Implementasi JSDoc di Aplikasi

Dari [`models/produkModel.js`](../models/produkModel.js):

```js
/**
 * Mengambil detail satu produk berdasarkan ID.
 * @param {number|string} id - ID unik produk.
 * @returns {Promise<Object|null>} Data produk jika ditemukan, atau null jika tidak ada.
 */
async function getById(id) {
  const row = await Produk.findByPk(Number(id), {
    include: [{ model: Kategori, attributes: ['namaKategori'] }],
  });
  return row ? formatRow(row) : null;
}
```

Dari [`services/metricsService.js`](../services/metricsService.js):

```js
/**
 * Menghitung nilai persentil (misal p50, p95, p99) dari kumpulan angka durasi dalam milidetik.
 * @param {number[]} nilai - Daftar durasi request dalam milidetik.
 * @param {number} persentil - Persentil yang ingin dihitung (0 sampai 100).
 * @returns {number} Nilai persentil dibulatkan hingga 2 angka desimal.
 */
function hitungPersentil(nilai, persentil) {
  if (!Array.isArray(nilai) || nilai.length === 0) return 0;
  const terurut = [...nilai].sort((a, b) => a - b);
  const index = Math.ceil((persentil / 100) * terurut.length) - 1;
  const hasil = terurut[Math.max(0, Math.min(index, terurut.length - 1))];
  return Math.round(hasil * 100) / 100;
}
```

---

## 9. Ringkasan Perubahan `README.md` dan Dokumentasi Aplikasi

File [`README.md`](../README.md) telah diperbarui agar sepenuhnya sesuai dengan kondisi proyek terbaru:

- **Fitur Utama:** Menambahkan deskripsi **Performance Monitoring & Load Testing** (`/health`, `/ready`, `/api/metrics`, `X-Request-Id`, structured JSON logging, dan `scripts/load-test.js`) serta memperbarui jumlah pengujian otomatis (`22` file uji, `193` kasus uji).
- **Struktur Proyek:** Memperbarui pohon folder sesuai hasil refactoring — mengganti `bot/commands.js` menjadi `bot/commands/`, mengganti `models/db_model.js` menjadi model per file (`models/kategori.js`, `produk.js`, `komentar.js`, `pesanan.js`, `index.js`), menambahkan folder `seeders/`, `config/initDb.js`, `controllers/monitoringController.js`, `services/metricsService.js`, dan `scripts/load-test.js`.
- **Arsitektur MVC:** Menambahkan layer **Seeder (`seeders/`)** serta memperbarui penjelasan pemisahan JS dari view (tanpa inline `<script>`).
- **Panduan Pengujian:** Menambahkan perintah `npm run test:load` beserta contoh pemanggilan CLI dengan argumen kustom, serta tautan ke `tugas/week15-tugas.md`.
- **Tabel Route & API:** Menambahkan endpoint monitoring baru (`GET /health`, `GET /ready`, `GET /api/metrics`) yang benar-benar sudah diimplementasikan dan teruji.
