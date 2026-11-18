const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const db = require('../config/db');

// Buat database jika belum ada (berguna saat teammate baru clone & start Laragon/MariaDB)
async function ensureDatabaseExists() {
  const dbName = process.env.DB_NAME || 'sepatuin_db';
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Nama database tidak valid: ${dbName}`);
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  } finally {
    await connection.end();
  }
}

// Buat tabel jika belum ada
async function createTables() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS kategori (
      id INT AUTO_INCREMENT PRIMARY KEY,
      namaKategori VARCHAR(50) NOT NULL UNIQUE
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS produk (
      id INT AUTO_INCREMENT PRIMARY KEY,
      kategori_id INT NOT NULL,
      nama VARCHAR(150) NOT NULL,
      harga DECIMAL(12, 2) NOT NULL,
      ukuran VARCHAR(100) NOT NULL,
      stok INT NOT NULL DEFAULT 0,
      label VARCHAR(50) NULL,
      gambar TEXT NULL,
      FOREIGN KEY (kategori_id) REFERENCES kategori(id) ON DELETE RESTRICT
    )
  `);
}

// Isi data awal hanya jika tabel masih kosong (aman dijalankan berulang kali)
async function insertData() {
  const [[{ totalKategori }]] = await db.query(
    'SELECT COUNT(*) AS totalKategori FROM kategori'
  );
  if (totalKategori === 0) {
    await db.query(`
      INSERT INTO kategori (id, namaKategori) VALUES
      (1, 'Lari'),
      (2, 'Kasual'),
      (3, 'Formal')
    `);
  }

  const [[{ totalProduk }]] = await db.query(
    'SELECT COUNT(*) AS totalProduk FROM produk'
  );
  if (totalProduk === 0) {
    await db.query(`
      INSERT INTO produk (id, kategori_id, nama, harga, ukuran, stok, label, gambar) VALUES
      (1, 1, 'Urban Runner X1', 550000.00, '39,40,41,42,43', 12, 'Terlaris', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400'),
      (2, 2, 'Classic White Sneaker', 420000.00, '38,39,40,41,42', 8, 'Baru', 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&q=80&w=400'),
      (3, 3, 'Vintage Leather Boots', 890000.00, '40,41,42,43,44', 5, NULL, 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&q=80&w=400'),
      (4, 1, 'Aero Sprint Black', 600000.00, '39,40,41,42,43', 10, 'Diskon 20%', 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&q=80&w=400'),
      (5, 1, 'Cloud Cushion Pro', 750000.00, '39,40,41,42,43,44', 7, 'Bantalan empuk', ''),
      (6, 1, 'Starter Run Lite', 380000.00, '38,39,40,41,42', 15, 'Cocok pemula', '')
    `);
  }
}

async function initDatabase() {
  await ensureDatabaseExists();
  await createTables();
  await insertData();
  console.log('Database & tabel siap digunakan.');
}

// Bisa dijalankan langsung via `node models/db_model.js`
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Gagal inisialisasi database:', err.message);
      process.exit(1);
    });
}

module.exports = { initDatabase, createTables, insertData };
