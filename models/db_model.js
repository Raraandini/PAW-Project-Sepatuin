const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Definisi Model Kategori (cocokkan dengan tabel 'kategori' yang sudah ada)
const Kategori = sequelize.define(
  'Kategori',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    namaKategori: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: 'kategori',
    timestamps: false,
  }
);

// Definisi Model Produk (cocokkan dengan tabel 'produk' yang sudah ada)
const Produk = sequelize.define(
  'Produk',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    kategori_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    nama: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    harga: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    ukuran: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    stok: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    label: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    gambar: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'produk',
    timestamps: false,
  }
);

// menambahkan tabel komentar
const Komentar = sequelize.define(
  'Komentar',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    produk_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    // ID akun penulis. Kosong untuk komentar lama, yang hanya boleh dihapus admin
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    nama: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'Anonim',
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },
    isi: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'komentar',
    timestamps: false,
  }
);

// Tabel pesanan. Nama produk dan harga disalin agar riwayat tidak berubah saat produk diedit
const Pesanan = sequelize.define(
  'Pesanan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    kode: { type: DataTypes.STRING(20), allowNull: true, unique: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    nama_pembeli: { type: DataTypes.STRING(100), allowNull: false },
    produk_id: { type: DataTypes.INTEGER, allowNull: true },
    nama_produk: { type: DataTypes.STRING(150), allowNull: false },
    ukuran: { type: DataTypes.INTEGER, allowNull: false },
    jumlah: { type: DataTypes.INTEGER, allowNull: false },
    harga_satuan: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    total: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Dibuat' },
  },
  {
    tableName: 'pesanan',
    timestamps: true,
    updatedAt: false,
  }
);

// Relasi: Satu Kategori punya banyak Produk, satu Produk milik satu Kategori
Kategori.hasMany(Produk, { foreignKey: 'kategori_id' });
Produk.belongsTo(Kategori, { foreignKey: 'kategori_id', onDelete: 'RESTRICT' });

// Satu Produk punya banyak Komentar,jika produk dihapus, komentar terkait juga dihapus
Produk.hasMany(Komentar, { foreignKey: 'produk_id', onDelete: 'CASCADE' });
Komentar.belongsTo(Produk, { foreignKey: 'produk_id', onDelete: 'CASCADE' });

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

// Pastikan kolom rating tersedia di tabel komentar (aman untuk database lama)
async function ensureKomentarRatingColumn() {
  const queryInterface = sequelize.getQueryInterface();
  const tableDesc = await queryInterface.describeTable('komentar');
  if (!tableDesc.rating) {
    await queryInterface.addColumn('komentar', 'rating', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    });
  }
  if (!tableDesc.user_id) {
    await queryInterface.addColumn('komentar', 'user_id', {
      type: DataTypes.INTEGER,
      allowNull: true,
    });
  }
}

// Buat tabel otomatis jika belum ada menggunakan Sequelize sync
async function createTables() {
  await sequelize.sync();
  await ensureKomentarRatingColumn();
}

// Isi data awal hanya jika tabel masih kosong (aman dijalankan berulang kali)
async function insertData() {
  const totalKategori = await Kategori.count();
  if (totalKategori === 0) {
    await Kategori.bulkCreate([
      { id: 1, namaKategori: 'Lari' },
      { id: 2, namaKategori: 'Kasual' },
      { id: 3, namaKategori: 'Formal' },
    ]);
  }

  const totalProduk = await Produk.count();
  if (totalProduk === 0) {
    await Produk.bulkCreate([
      {
        id: 1,
        kategori_id: 1,
        nama: 'Urban Runner X1',
        harga: 550000.0,
        ukuran: '39,40,41,42,43',
        stok: 12,
        label: 'Terlaris',
        gambar: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 2,
        kategori_id: 2,
        nama: 'Classic White Sneaker',
        harga: 420000.0,
        ukuran: '38,39,40,41,42',
        stok: 8,
        label: 'Baru',
        gambar: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 3,
        kategori_id: 3,
        nama: 'Vintage Leather Boots',
        harga: 890000.0,
        ukuran: '40,41,42,43,44',
        stok: 5,
        label: null,
        gambar: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 4,
        kategori_id: 1,
        nama: 'Aero Sprint Black',
        harga: 600000.0,
        ukuran: '39,40,41,42,43',
        stok: 10,
        label: 'Diskon 20%',
        gambar: 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&q=80&w=400',
      },
      {
        id: 5,
        kategori_id: 1,
        nama: 'Cloud Cushion Pro',
        harga: 750000.0,
        ukuran: '39,40,41,42,43,44',
        stok: 7,
        label: 'Bantalan empuk',
        gambar: '',
      },
      {
        id: 6,
        kategori_id: 1,
        nama: 'Starter Run Lite',
        harga: 380000.0,
        ukuran: '38,39,40,41,42',
        stok: 15,
        label: 'Cocok pemula',
        gambar: '',
      },
    ]);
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

module.exports = { initDatabase, createTables, insertData, Kategori, Produk, Komentar, Pesanan, sequelize };