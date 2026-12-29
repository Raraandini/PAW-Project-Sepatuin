const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Definisi Model Kategori (tabel 'kategori')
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

module.exports = Kategori;
