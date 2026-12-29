const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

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

module.exports = Pesanan;
