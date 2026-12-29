// Membuat / memastikan akun admin tersedia berdasarkan .env (ADMIN_EMAIL & ADMIN_PASSWORD).
// Dipanggil saat server pertama kali start, sehingga tim tidak perlu insert manual ke database.
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');

async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = String(process.env.ADMIN_PASSWORD || '');

  if (!email || !password) {
    console.log('[ADMIN] ADMIN_EMAIL / ADMIN_PASSWORD belum diisi di .env, pembuatan akun admin dilewati.');
    return null;
  }

  const existing = await User.findOne({ where: { email } });

  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`[ADMIN] Akun '${email}' dinaikkan perannya menjadi admin.`);
    } else {
      console.log(`[ADMIN] Akun admin '${email}' sudah tersedia.`);
    }
    return existing;
  }

  if (password.length < 6) {
    console.warn('[ADMIN] ADMIN_PASSWORD minimal 6 karakter, akun admin tidak dibuat.');
    return null;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const admin = await User.create({
    nama: String(process.env.ADMIN_NAME || 'Admin Sepatuin'),
    email,
    password: hashedPassword,
    role: 'admin',
  });
  console.log(`[ADMIN] Akun admin '${email}' berhasil dibuat.`);
  return admin;
}

module.exports = { ensureAdmin };
