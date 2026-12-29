// Inisialisasi database: buat database jika belum ada, sinkronisasi tabel, lalu jalankan seeder
const mysql = require('mysql2/promise');
const { DataTypes } = require('sequelize');
const { sequelize } = require('../models');
const { insertData } = require('../seeders/seedData');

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

// Pastikan kolom rating dan user_id tersedia di tabel komentar (aman untuk database lama)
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

async function initDatabase() {
  await ensureDatabaseExists();
  await createTables();
  await insertData();
  console.log('Database & tabel siap digunakan.');
}

// Bisa dijalankan langsung via `node config/initDb.js`
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Gagal inisialisasi database:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseExists, ensureKomentarRatingColumn, createTables, initDatabase };
