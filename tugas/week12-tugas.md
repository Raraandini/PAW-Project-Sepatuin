#  Laporan: Keamanan Dasar Aplikasi Web (Pertemuan 12)

## 1. Identitas

Nama, NIM, kelas, dan tanggal praktikum.
|Nama|NIM|Kelas|Tanggal Praktikum|
|---|---|---|---|
|Yusar Muhammad Fakhri|20250140127|C|10 Desember 2026|
|Muhammad Zidan Fathun Najja|20250140142|C|10 Desember 2026|
|Ally Cahhyo Virmansyah|20250140147|C|10 Desember 2026|
|Ahmad Fitri Riadi Rizki|20250140130|C|10 Desember 2026|
|Rara Andini Batrisyia|20240140152|C|10 Desember 2026|
|Miftahul Jannah|20240140191|C|10 Desember 2026|
|Beby Ayu Verananda|20240140246|C|10 Desember 2026|

## 2. Ringkasan Hasil Tes

 Test Files  17 passed (17)
      Tests  137 passed (137)
   Start at  10:03:18
   Duration  1.97s (import 79%, tests 10%, worker 5%, transform 4%, setup 3%)

 % Coverage report from v8
----------------------------------|---------|----------|---------|---------|-------------------
File                              | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
----------------------------------|---------|----------|---------|---------|-------------------
All files                         |   95.72 |    94.41 |   95.08 |   95.62 |                   
 PAW-Project-Sepatuin             |    82.5 |    83.33 |      50 |    82.5 |                   
  app.js                          |    82.5 |    83.33 |      50 |    82.5 | 56-63,68          
 PAW-Project-Sepatuin/controllers |   98.42 |    93.75 |     100 |   98.41 |                   
  chat.controller.js              |     100 |      100 |     100 |     100 |                   
  halamanController.js            |     100 |       50 |     100 |     100 | 7-14              
  komentarController.js           |   97.67 |    96.29 |     100 |   97.67 | 48                
  produkController.js             |   98.18 |      100 |     100 |   98.18 | 36                
  statusController.js             |     100 |      100 |     100 |     100 |                   
 PAW-Project-Sepatuin/middlewares |     100 |      100 |     100 |     100 |                   
  logger.js                       |     100 |      100 |     100 |     100 |                   
  sanitizeBody.js                 |     100 |      100 |     100 |     100 |                   
  securityHeaders.js              |     100 |      100 |     100 |     100 |                   
  validateChatInput.js            |     100 |      100 |     100 |     100 |                   
 PAW-Project-Sepatuin/models      |   89.28 |    90.47 |      95 |   88.46 |                   
  komentarModel.js                |     100 |      100 |     100 |     100 |                   
  produkModel.js                  |   86.66 |    89.47 |   93.33 |   85.36 | 72-90             
 PAW-Project-Sepatuin/routes      |     100 |      100 |     100 |     100 |                   
  apiRoutes.js                    |     100 |      100 |     100 |     100 |                   
  chat.routes.js                  |     100 |      100 |     100 |     100 |                   
  webRoutes.js                    |     100 |      100 |     100 |     100 |                   
 PAW-Project-Sepatuin/services    |     100 |      100 |     100 |     100 |                   
  gemini.service.js               |     100 |      100 |     100 |     100 |                   
 PAW-Project-Sepatuin/utils       |     100 |      100 |     100 |     100 |                   
  formatRupiah.js                 |     100 |      100 |     100 |     100 |                   
----------------------------------|---------|----------|---------|---------|-------------------

## 3. Analisis SQL Injection

- **Payload yang diuji:** `' OR '1'='1` (pada kolom pencarian produk) dan `' OR '1'='1'--` (pada chatbot).
- **Hasil Pengamatan & Status (`AMAN`):**
  - Input SQL injection tidak memengaruhi struktur maupun hasil query pencarian (aplikasi tetap menampilkan `0 hasil` / `"tidak ditemukan"`, bukan seluruh isi tabel database).
  - Backend menggunakan **Sequelize ORM** yang secara default menerapkan *parameterized query / prepared statement*, sehingga seluruh input pengguna diperlakukan murni sebagai data (nilai pencarian), bukan bagian dari perintah SQL.
- **Bukti Pengujian:**
  ![Bukti SQL Injection - Pencarian](Week12-SQLI_test.png)
  ![Bukti SQL Injection - Chatbot](Week12-SQLI_test2.png)

## 4. Analisis XSS dan Output

- **Perbandingan HTML Escaping (`<%= %>` vs `<%- %>`):**
  - **Payload 1 (`<b>apa gitu</b>`):** Pada output `<%- %>` (Raw HTML), tag `<b>` diproses oleh browser sehingga teks berubah menjadi **tebal** (**RENTAN**). Sedangkan pada `<%= %>` (Auto-Escape), karakter khusus HTML (`<`, `>`) diubah menjadi entitas teks sehingga tag tampil utuh sebagai teks biasa (**AMAN**).
    ![Perbandingan HTML Escaping - Bold](week12-HtmlEscaping.png)
  - **Payload 2 (`<img src=x onerror=alert(1)>`):** Pada output `<%- %>`, elemen gambar diproses oleh browser (muncul ikon gambar rusak/*broken image*) dan langsung mengeksekusi event handler `onerror=alert(1)` yang memunculkan pop-up `1` (**RENTAN**). Sedangkan pada `<%= %>`, elemen tidak diproses browser dan hanya tampil sebagai teks biasa (**AMAN**).
    ![Perbandingan HTML Escaping - Img](week12-HtmlEscaping2.png)
  - **Kesimpulan Auto-Escape:** Output yang berasal dari input pengguna wajib menggunakan auto-escape (`<%= %>`) secara default agar browser tidak menafsirkan input sebagai kode HTML atau JavaScript berbahaya (mencegah serangan XSS). Pada kode produksi (`views/homepage.ejs`), seluruh output input pengguna telah dipastikan menggunakan `<%= %>`.

- **Pengujian XSS (Pencarian, Chat AI, & Automated Test — AMAN):**
  - **Payload yang diuji:** `<script>alert('XSS dari ' + document.cookie)</script>` (pada fitur Chat AI & `tests/keamanan/xss.test.js`), `<script>alert(1)</script>`, dan `<div onmouseover="alert(1)">tes</div>` (pada kolom pencarian).
  - **Hasil Pengamatan:** Seluruh script tidak dieksekusi oleh browser dan hanya tampil sebagai teks biasa. Output dari Chat AI juga ditampilkan secara aman, dan seluruh 5 skenario pada `tests/keamanan/xss.test.js` berhasil lulus (*passed*).
  - **Sink yang digunakan (`textContent` vs `innerHTML`) dan alasannya:** Aplikasi menggunakan **`textContent`** (`bubble.textContent = text` pada Chat AI dan `isi.textContent = k.isi` pada komentar), bukan `innerHTML`, agar browser merender data dinamis murni sebagai teks biasa dan tidak mem-parsing tag HTML maupun event handler seperti `onmouseover` atau `<script>`. Di sisi backend (`controllers/komentarController.js`), input yang mengandung `<` atau `>` juga langsung ditolak dengan status `400 Bad Request`.
  - **Peran CSP:** Middleware `middlewares/securityHeaders.js` menerapkan header `Content-Security-Policy` (beserta `X-Content-Type-Options: nosniff` dan `X-Frame-Options: DENY`) sebagai lapisan pertahanan tambahan di sisi browser untuk membatasi sumber daya apa saja yang boleh dimuat dan dijalankan oleh halaman web, terutama untuk mengurangi risiko XSS dan clickjacking.
  - **Bukti Pengujian XSS:**
    ![Bukti Pengujian XSS - Pencarian](Week12-Xss_test.png)
    ![Bukti Pengujian XSS - Chat AI & Vitest](Week12-Xss_test2.png)

## 5. Validasi dan Sanitasi

- **Validasi Input Server-Side:**
  - **Skenario 1 — Satu Field Wajib Kosong (`nama: ""`, `harga: -50000`, `stok: -1`):** Pengujian dilakukan dengan mengirim request langsung ke endpoint `POST /api/produk` melewati validasi HTML frontend. Backend berhasil menolak request dengan status `400 Bad Request` dan pesan `"nama, kategori, dan harga wajib diisi"` (**AMAN**).
    ![Bukti Validasi Server-Side](week12-ValidasiServerSide.png)
  - **Skenario 2 — Input Kosong Langsung (`{}`):** Pengiriman body JSON kosong langsung ke `POST /api/produk` berhasil ditolak oleh server dengan respons error `"nama, kategori, dan harga wajib diisi"` (**AMAN**).
  - **Skenario 3 — Angka Sangat Besar (`harga: 999999999999999`, `stok: 999999999`):** Pada pengujian awal sempat diterima server dan terpotong oleh batas kolom database (`9999999999.99`). Setelah ditambahkan validasi batas maksimum di `controllers/produkController.js`, request kini langsung ditolak dengan status `400 Bad Request` dan pesan `"harga harus berupa angka valid antara 0 sampai 100.000.000"` (**AMAN — Setelah Perbaikan**).
  - **Skenario 4 — Tipe Data Tidak Sesuai (`harga: "seratusribu"`, `stok: "sepuluh"`):** Pada pengujian awal sempat diterima server dan terkonversi menjadi `0`. Setelah ditambahkan validasi tipe numerik ketat di `controllers/produkController.js`, request kini langsung ditolak dengan status `400 Bad Request` dan pesan `"harga harus berupa angka valid antara 0 sampai 100.000.000"` (**AMAN — Setelah Perbaikan**).
    ![Bukti Validasi Server-Side Tambahan](week12-ValidasiServerSide2.png)

- **Aturan Validasi dan Sanitasi yang Ditambahkan:**
  - **Sanitasi Input (`middlewares/sanitizeBody.js`):** Menghapus spasi berlebih di awal/akhir teks (*trimming*) dan menolak input yang mengandung tag HTML atau atribut event berbahaya sebelum masuk ke controller.
  - **Validasi Numerik Server-Side (`controllers/produkController.js`):** Memastikan field `harga` berupa angka valid dalam rentang `0`–`100.000.000` dan `stok` berupa bilangan bulat dalam rentang `0`–`100.000`, serta langsung mengembalikan HTTP `400 Bad Request` jika tidak sesuai.

- **Contoh Input yang Ditolak dan Diterima:**
  - **Contoh input yang ditolak:** Input mengandung tag HTML berbahaya (`<script>alert(1)</script>`) langsung ditolak oleh middleware sanitasi dengan status `400 Bad Request` dan pesan `"Input tidak boleh mengandung tag HTML atau atribut event berbahaya"` (**AMAN**).
    ![Contoh input yang ditolak](week12-HasilSanitasi.png)
  - **Contoh input yang diterima:** Input valid dengan spasi berlebih di awal dan akhir (`"   contoh produk   "`, `"   Casual   "`) berhasil diproses (`201 Created`) dengan spasi yang tidak diperlukan otomatis dihapus (*trimmed*) menjadi `"contoh produk"` dan `"Casual"` tanpa mengubah makna data (**AMAN**).
    ![Contoh input yang diterima](week12-HasilSanitasiDiterima.png)

## 6. Tabel Analisis Temuan

| Temuan | Kondisi sebelum | Bukti | Perbaikan | Tes |
|---|---|---|---|---|
| Validasi numerik `POST /api/produk` kurang ketat | Angka sangat besar (`999999999999999`) dan string (`"seratusribu"`) lolos dan tersimpan ke database | Pengujian awal `POST /api/produk` (bagian 5) | Tambah validasi numerik ketat & batas maksimum `harga`/`stok` di `controllers/produkController.js` | Uji ulang PowerShell (`400 Bad Request` pada semua skenario) |
| Belum ada sanitasi body API | `req.body` langsung diteruskan ke model tanpa pembersihan input | `routes/apiRoutes.js` & hasil uji bagian 5 | Tambah `middlewares/sanitizeBody.js` di `apiRoutes.js` | `sanitizeBody.test.js` (5 passed) & Postman (`201`/`400`) |
| Potensi XSS pada input & DOM | Input `<script>` / `on*=` berisiko dieksekusi di browser | Payload `<script>alert('XSS dari ' + document.cookie)</script>` & `onmouseover` | Tolak `<`/`>` & `on*=`, pakai `textContent`, auto-escape `<%= %>`, + CSP | `xss.test.js` (5 passed) & uji browser |
| Potensi SQL Injection | Query raw string rentan manipulasi SQL | Uji `' OR '1'='1` & `' OR '1'='1'--` (bagian 3) | *Parameterized query* lewat Sequelize ORM | `products.test.js`, `komentar.test.js`, & uji pencarian (`0 hasil`) |
| Header keamanan HTTP minim | `X-Powered-By` tampil, rentan *clickjacking* & MIME *sniffing* | Header respons default Express | `app.disable('x-powered-by')` & `middlewares/securityHeaders.js` | `xss.test.js` (header check passed) |

## 7. Kesimpulan

Pada aplikasi web Sepatuin, celah yang paling berisiko adalah **XSS**, **SQL Injection**, dan **input tidak valid** melalui form maupun endpoint API (seperti data produk, komentar, pencarian, dan Chat AI), karena dapat mengeksekusi skrip berbahaya di sisi klien, memanipulasi query database, atau merusak integritas data. Langkah paling efektif untuk mencegahnya adalah menerapkan pertahanan berlapis (*defense in depth*): melakukan sanitasi input di `middlewares/sanitizeBody.js`, menambahkan validasi numerik ketat di `controllers/produkController.js`, menggunakan *parameterized query* melalui Sequelize ORM, merender output dengan auto-escape EJS (`<%= %>`) serta `textContent` di frontend, dan memasang header keamanan HTTP termasuk `Content-Security-Policy` (`middlewares/securityHeaders.js`). Sebagai pengembangan keamanan lanjutan, disarankan menambahkan autentikasi/login admin untuk membatasi akses endpoint CRUD produk (`POST`, `PUT`, `DELETE /api/produk`).

## 8. Lampiran

- **Percobaan XSS:**
  ![Percobaan XSS 1](Week12-Xss_test.png)
  ![Percobaan XSS 2](Week12-Xss_test2.png)

- **Percobaan SQL Injection:**
  ![Percobaan SQL Injection 1](Week12-SQLI_test.png)
  ![Percobaan SQL Injection 2](Week12-SQLI_test2.png)

- **Sanitasi Input:**
  ![Sanitasi Ditolak](week12-HasilSanitasi.png)
  ![Sanitasi Diterima](week12-HasilSanitasiDiterima.png)

- **HTML Escaping (`<%= %>` vs `<%- %>`):**
  ![Perbandingan HTML Escaping 1](week12-HtmlEscaping.png)
  ![Perbandingan HTML Escaping 2](week12-HtmlEscaping2.png)

- **Validasi Input Server-Side:**
  ![Bukti Validasi Server-Side 1](week12-ValidasiServerSide.png)
  ![Bukti Validasi Server-Side 2](week12-ValidasiServerSide2.png)