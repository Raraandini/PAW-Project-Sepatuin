// Cek koneksi database. Jalankan: npm run db:cek
const sequelize = require('../config/db');

async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('Berhasil terhubung ke MySQL database via Sequelize!');
    process.exit(0);
  } catch (error) {
    console.error('Gagal terhubung ke MySQL:', error.message);
    process.exit(1);
  }
}

testConnection();
