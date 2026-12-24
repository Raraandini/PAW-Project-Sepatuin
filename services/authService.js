// Service: aturan bisnis autentikasi (validasi akun, hash password, pembuatan token JWT)
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const authConfig = require('../config/auth');
const AppError = require('../utils/appError');

// Data user yang aman dikirim ke client (tanpa password)
function dataUserAman(user) {
  return { id: user.id, nama: user.nama, email: user.email, role: user.role };
}

// Validasi Nama Lengkap: hanya huruf dan spasi (tanpa simbol/angka)
function validasiNama(namaClean) {
  if (!/^[a-zA-Z\s]+$/.test(namaClean)) {
    throw new AppError(400, 'Nama lengkap hanya boleh berisi huruf dan spasi, tanpa simbol');
  }
}

// Validasi Email: format dasar, tidak diawali/diakhiri simbol, dan tidak ada simbol berurutan
function validasiEmail(emailClean) {
  const emailParts = emailClean.split('@');
  if (emailParts.length !== 2 || !emailParts[0] || !emailParts[1] || !emailParts[1].includes('.')) {
    throw new AppError(400, 'Format email tidak valid');
  }

  const [localPart, domainPart] = emailParts;

  // Tidak boleh diawali atau diakhiri simbol (contoh salah: .budi@gmail.com atau budi.@gmail.com)
  if (/^[^a-zA-Z0-9]|[^a-zA-Z0-9]$/.test(localPart)) {
    throw new AppError(400, 'Email tidak boleh diawali atau diakhiri dengan simbol');
  }

  // Simbol tidak boleh ditulis berurutan dua kali (contoh salah: budi..santoso@gmail.com)
  if (/[^a-zA-Z0-9]{2,}/.test(localPart) || /[^a-zA-Z0-9]{2,}/.test(domainPart)) {
    throw new AppError(400, 'Simbol pada email tidak boleh ditulis berurutan dua kali');
  }
}

// Daftarkan akun baru dengan role 'user'
async function register({ nama, email, password } = {}) {
  if (!nama || !email || !password) {
    throw new AppError(400, 'Nama, email, dan password wajib diisi');
  }

  const namaClean = nama.trim();
  const emailClean = email.toLowerCase().trim();

  validasiNama(namaClean);
  validasiEmail(emailClean);

  if (password.length < 6) {
    throw new AppError(400, 'Password minimal 6 karakter');
  }
  // Aktifkan aturan ini jika password juga tidak boleh mengandung simbol sama sekali:
  // if (!/^[a-zA-Z0-9]+$/.test(password)) {
  //   throw new AppError(400, 'Password hanya boleh berisi huruf dan angka, tanpa simbol');
  // }

  const existingUser = await User.findOne({ where: { email: emailClean } });
  if (existingUser) {
    throw new AppError(409, 'Email sudah terdaftar');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    nama: namaClean,
    email: emailClean,
    password: hashedPassword,
    role: 'user',
  });

  return dataUserAman(user);
}

// Cek email & password, lalu buat token JWT untuk cookie login
async function login({ email, password } = {}) {
  if (!email || !password) {
    throw new AppError(400, 'Email dan password wajib diisi');
  }

  const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
  if (!user) {
    throw new AppError(401, 'Email atau password salah');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Email atau password salah');
  }

  const token = jwt.sign(
    { id: user.id, nama: user.nama, email: user.email, role: user.role },
    authConfig.jwtSecret(),
    { expiresIn: authConfig.tokenExpiresIn }
  );

  return { token, user: dataUserAman(user) };
}

module.exports = { register, login };
