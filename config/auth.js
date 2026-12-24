// Konfigurasi autentikasi (JWT)
require('./env');

module.exports = {
  // Dibaca saat dipanggil supaya perubahan process.env (misal saat testing) tetap berlaku
  jwtSecret: () => process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026',
  tokenExpiresIn: '1d',
  cookieName: 'token',
};
