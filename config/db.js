// Konfigurasi koneksi Sequelize ke database MySQL/MariaDB
require('./env');
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false, // Matikan log query SQL di terminal agar rapi
  }
);

module.exports = sequelize;
