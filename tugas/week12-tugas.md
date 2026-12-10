# Template Laporan: Keamanan Dasar Aplikasi Web (Pertemuan 12)

## 1. Identitas

Nama, NIM, kelas, dan tanggal praktikum.
|Nama|NIM|Kelas|Tanggal Praktikum|
|---|---|---|---|
|Yusar Muhammad Fakhri|20250140127|C|10 Desember 2026|
|Zidan|20250140xxx|C||
|Ally|20250140xxx|C||
|Fitri|20250140xxx|C||
|xxxx|xxxxxxxxxx|C||
|xxxx|xxxxxxxxxx|C||
|xxxx|xxxxxxxxxx|C||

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

- Payload yang diuji: <div onmouseover="alert(1)">tes</div>  dan <script>alert(1)</script>
- Sink yang digunakan (textContent atau innerHTML), dan alasannya:
onmouseover jadi alert langsung jalan karna baca event mouse, lalu script alert(1), cara classic XSS, paling cepat
- Peran CSP:
berperan sebagai lapisan pertahanan di sisi browser untuk membatasi sumber daya apa saja yang boleh dimuat dan dijalankan oleh halaman web, terutama untuk mengurangi resiko XSS dan clickjacking.

## 5. Validasi dan Sanitasi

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
| | | | | |

## 7. Kesimpulan

Satu paragraf: apa yang paling berisiko, dan apa yang paling efektif mencegahnya.


## 8. Lampiran

Kode tes yang Anda tambahkan dan tangkapan layar hasil tes.
