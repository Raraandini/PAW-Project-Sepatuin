# Sepatuin

**Sepatuin** adalah aplikasi web e-commerce katalog sepatu B2C yang dirancang untuk mempercepat dan mempermudah calon pembeli dalam mencari informasi produk. Aplikasi ini menggabungkan katalog produk sepatu dengan asisten virtual AI berbasis Google Gemini untuk menjawab pertanyaan seputar kategori, harga, ketersediaan ukuran, perbandingan produk, hingga panduan pembelian secara instan.

## Fitur Utama (Berdasarkan PRD & Implementasi)

- **Pencarian & Layanan Informasi via Chatbot AI (`F-01`):** Widget chatbot interaktif di pojok kanan bawah halaman yang menggunakan Google Gemini API untuk menjawab pertanyaan seputar daftar kategori sepatu, harga produk, ketersediaan ukuran/stok, panduan alur transaksi, serta tips perawatan sepatu.
- **Perbandingan Produk (`F-02`):** Membantu pengguna membandingkan spesifikasi, harga, dan ketersediaan ukuran antarproduk sepatu yang dipilih.
- **Komentar / Ulasan Produk (`F-03`):** Memungkinkan pengguna menambah, melihat, dan menghapus ulasan pengalaman terhadap produk sepatu. **Wajib login/daftar akun** sebelum boleh berkomentar atau memberi bintang rating — nama pengomentar diambil dari akun yang sedang login.
- **Manajemen Katalog Produk (CRUD):** Pengelolaan data produk dan kategori sepatu melalui REST API dan tampilan halaman web berbasis EJS.
- **Login, Register & Role Admin (`F-04`):** Pengunjung wajib punya akun untuk masuk (halaman `/register` bila belum punya). Ada role `user` dan `admin` — hanya **admin** yang bisa menambah, mengedit, dan menghapus produk sepatu lewat section "Manajemen Produk" di halaman utama. Akun admin dibuat otomatis saat server start dari `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env`.
- **Validasi Input & Logging:** Pemeriksaan pesan chatbot (`validateChatInput`) agar mampu menangani input kosong atau tidak valid, serta pencatatan aktivitas request (`logger`).
- **Automated Testing & Code Coverage:** Pengujian unit dan integrasi otomatis menggunakan Vitest.

## Teknologi

- [Node.js](https://nodejs.org/) dan [Express](https://expressjs.com/)
- [MySql2](https://www.npmjs.com/package/mysql2)
- [Sequelize](https://sequelize.org/)
- [EJS](https://ejs.co/) sebagai view engine
- [Google Gemini AI](https://ai.google.dev/)
- [Vitest](https://vitest.dev/) untuk unit & integration testing

## Struktur Proyek

```text
PAW-Project-Sepatuin/
├── config/
│   ├── config.js
│   ├── db.js
│   └── gemini.js
├── controllers/
│   ├── chat.controller.js
│   ├── halamanController.js
│   ├── komentarController.js
│   ├── produkController.js
│   └── statusController.js
├── middlewares/
│   ├── logger.js
│   └── validateChatInput.js
├── models/
│   ├── db_model.js
│   ├── komentarModel.js
│   └── produkModel.js
├── public/
├── routes/
│   ├── apiRoutes.js
│   ├── chat.routes.js
│   └── webRoutes.js
├── services/
│   └── gemini.service.js
├── tests/
│   ├── fixtures/
│   ├── integration/
│   ├── setup/
│   └── unit/
├── tugas/
│   └── week11-tugas.md
├── utils/
│   └── formatRupiah.js
├── views/
│   ├── partials/
│   ├── 404.ejs
│   ├── homepage.ejs
│   └── info-jurnal.ejs
├── .env.example
├── .gitignore
├── app.js
├── package.json
├── package-lock.json
├── test_db.js
└── vitest.config.js
```

`app.js` menginisialisasi Express, mengatur view engine EJS, memasang middleware (`logger`, `express.json()`, dan `express.static` untuk folder `public`), serta mendaftarkan route API, route chat, dan route halaman web.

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

2. Buat file `.env` dari `.env.example` dan sesuaikan kredensial database serta `GEMINI_API_KEY`.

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

Tabel `produk` dan `kategori` dibuat otomatis saat server pertama kali berjalan.

## Menjalankan Pengujian

```bash
npx vitest run tests/unit
npx vitest run tests/integration
npx vitest run --coverage
```

Hasil dokumentasi pengujian dan code coverage tersedia pada [`tugas/week11-tugas.md`](./tugas/week11-tugas.md).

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
| GET    | `/api/status`              | Mengecek status server / API                                |
| GET    | `/api/produk`              | Menampilkan seluruh data produk dari database               |
| GET    | `/api/produk/:id`          | Mengambil detail satu data produk berdasarkan ID            |
| POST   | `/api/produk`              | Menambah produk — **wajib login sebagai admin**             |
| PUT    | `/api/produk/:id`          | Memperbarui produk — **wajib login sebagai admin**          |
| DELETE | `/api/produk/:id`          | Menghapus produk — **wajib login sebagai admin**            |
| GET    | `/api/produk/:id/komentar` | Menampilkan daftar komentar berdasarkan ID produk           |
| POST   | `/api/produk/:id/komentar` | Menambah komentar/rating — **wajib login** (nama dari akun)  |
| DELETE | `/api/komentar/:id`        | Menghapus komentar berdasarkan ID komentar                  |
| POST   | `/api/chat`                | Mengirim pesan ke chatbot AI Gemini dan menerima balasan    |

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

