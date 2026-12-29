// Menggabungkan semua definisi model Sequelize dan mengatur relasinya
const sequelize = require('../config/db');
const Kategori = require('./kategori');
const Produk = require('./produk');
const Komentar = require('./komentar');
const Pesanan = require('./pesanan');
const User = require('./userModel');

// Relasi: Satu Kategori punya banyak Produk, satu Produk milik satu Kategori
Kategori.hasMany(Produk, { foreignKey: 'kategori_id' });
Produk.belongsTo(Kategori, { foreignKey: 'kategori_id', onDelete: 'RESTRICT' });

// Satu Produk punya banyak Komentar; jika produk dihapus, komentar terkait juga dihapus
Produk.hasMany(Komentar, { foreignKey: 'produk_id', onDelete: 'CASCADE' });
Komentar.belongsTo(Produk, { foreignKey: 'produk_id', onDelete: 'CASCADE' });

module.exports = { Kategori, Produk, Komentar, Pesanan, User, sequelize };
