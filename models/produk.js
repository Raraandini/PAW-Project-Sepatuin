const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Definisi Model Produk (tabel 'produk')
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

module.exports = Produk;
