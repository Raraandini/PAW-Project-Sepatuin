const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Definisi Model Komentar (tabel 'komentar')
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

module.exports = Komentar;
