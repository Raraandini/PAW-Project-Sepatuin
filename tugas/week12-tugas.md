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

- Payload yang diuji: `OR`1`=`1 dan `OR`1`=`1--
- Respons dan bukti database tidak tersentuh:
![Bukti satu](Week12-SQLI_test.png)
![Bukti satu](Week12-SQLI_test2.png)

## 4. Analisis XSS dan Output

- **Perbandingan HTML Escaping (`<%= %>` vs `<%- %>`):**
  - **Payload 1 (`<b>apa gitu</b>`):** Pada output `<%- %>` (Raw HTML), tag `<b>` diproses oleh browser sehingga teks berubah menjadi **tebal** (**RENTAN**). Sedangkan pada `<%= %>` (Auto-Escape), karakter khusus HTML (`<`, `>`) diubah menjadi entitas teks sehingga tag tampil utuh sebagai teks biasa (**AMAN**).
    ![Perbandingan HTML Escaping - Bold](week12-HtmlEscaping.png)
  - **Payload 2 (`<img src=x onerror=alert(1)>`):** Pada output `<%- %>`, elemen gambar diproses oleh browser (muncul ikon gambar rusak/*broken image*) dan langsung mengeksekusi event handler `onerror=alert(1)` yang memunculkan pop-up `1` (**RENTAN**). Sedangkan pada `<%= %>`, elemen tidak diproses browser dan hanya tampil sebagai teks biasa (**AMAN**).
    ![Perbandingan HTML Escaping - Img](week12-HtmlEscaping2.png)
  - **Kesimpulan Auto-Escape:** Output yang berasal dari input pengguna wajib menggunakan auto-escape (`<%= %>`) secara default agar browser tidak menafsirkan input sebagai kode HTML atau JavaScript berbahaya (mencegah serangan XSS). Pada kode produksi (`views/homepage.ejs`), seluruh output input pengguna telah dipastikan menggunakan `<%= %>`.
- Payload yang diuji: `<div onmouseover="alert(1)">tes</div>` dan `<script>alert(1)</script>`
- Sink yang digunakan (textContent atau innerHTML), dan alasannya:
onmouseover jadi alert langsung jalan karna baca event mouse, lalu script alert(1), cara classic XSS, paling cepat
- Peran CSP:
berperan sebagai lapisan pertahanan di sisi browser untuk membatasi sumber daya apa saja yang boleh dimuat dan dijalankan oleh halaman web, terutama untuk mengurangi resiko XSS dan clickjacking.

## 5. Validasi dan Sanitasi

- Validasi Input Server-Side (**AMAN**): 
Pengujian dilakukan dengan mengirim request langsung ke endpoint `POST /api/produk` menggunakan field `nama` kosong dan `harga` negatif (melewati validasi HTML frontend), dan backend tetap menolak request tersebut dengan status `400 Bad Request` (`"nama, kategori, dan harga wajib diisi"`).
!![Bukti Validasi Server-Side](week12-ValidasiServerSide.png)
- Aturan validasi yang Anda tambahkan atau ubah:
ada di folder `middlewares`, file `sanitizeBody.js`
- Contoh input yang ditolak dan yang diterima:
Contoh yg ditolak:
![Contoh yg ditolak](week12-HasilSanitasi.png)
Contoh yg diterima:
![Contoh yg diterima](week12-HasilSanitasiDiterima.png)

## 6. Tabel Analisis Temuan

| Temuan | Kondisi sebelum | Bukti | Perbaikan | Tes |
|---|---|---|---|---|
| Belum ada sanitasi body API | `req.body` langsung diteruskan ke model tanpa pembersihan input | `routes/apiRoutes.js` & hasil uji bagian 5 | Tambah `middlewares/sanitizeBody.js` di `apiRoutes.js` | `sanitizeBody.test.js` (5 passed) |
| Potensi XSS pada input & DOM | Input `<script>` / `on*=` berisiko dieksekusi di browser | Payload `<script>alert(1)</script>` & `onmouseover` | Tolak `<`/`>` & `on*=`, pakai `textContent` + CSP | `xss.test.js` (5 passed) |
| Potensi SQL Injection | Query raw string rentan manipulasi SQL | Uji `` `OR`1`=`1 `` & `` `OR`1`=`1-- `` (bagian 3) | Parameterized query lewat Sequelize ORM | `products.test.js` & `komentar.test.js` (passed) |
| Header keamanan HTTP minim | `X-Powered-By` tampil, rentan clickjacking & MIME sniffing | Header respons default Express | `app.disable('x-powered-by')` & `securityHeaders.js` | `xss.test.js` (header check passed) |

## 7. Kesimpulan

Pada aplikasi web ini, celah yang paling beresiko adalah XSS dan SQL Injection melalui input pengguna yang tidak tervalidasi (seperti body request produk, komentar, maupun parameter pencarian), karena dapat mengeksekusi skrip berbahaya di sisi klien atau memanipulasi data di database. Langkah yang paling efektif untuk mencegahnya adalah menerapkan pertahanan berlapis, yaitu melakukan sanitasi serta penolakan input berbahaya di sisi server melalui middleware `sanitizeBody.js` sebelum mencapai controller, menggunakan *parameterized query* lewat ORM Sequelize untuk menutup celah SQL Injection, merender data dinamis di frontend menggunakan `textContent` alih-alih `innerHTML`, serta memperkuat proteksi di sisi browser dengan header keamanan HTTP termasuk `Content-Security-Policy` (`securityHeaders.js`).


## 8. Lampiran

- percobaan XSS
![percobaan xss1](Week12-Xss_test.png)
![percobaan xss2](Week12-Xss_test2.png)

- Percobaan SQL Injection:
![percobaan sqli1](Week12-SQLI_test.png)
![percobaan sqli2](Week12-SQLI_test2.png)

- sanitasi:
![ss 1](week12-HasilSanitasi.png)
![ss 2](week12-HasilSanitasiDiterima.png)

- HTML Escaping (`<%= %>` vs `<%- %>`):
![Perbandingan HTML Escaping](week12-HtmlEscaping.png)

- Validasi Input Server-Side:
![Bukti Validasi Server-Side](week12-ValidasiServerSide.png)