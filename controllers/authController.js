const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const JWT_SECRET = process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';

// Render halaman
exports.showLogin = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('login', { error: null });
};

exports.showRegister = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('register', { error: null });
};

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { nama, email, password } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({ status: 'error', message: 'Nama, email, dan password wajib diisi' });
    }

    const namaClean = nama.trim();
    const emailClean = email.toLowerCase().trim();

    // 1. Validasi Nama Lengkap: hanya huruf dan spasi (tanpa simbol/angka)
    if (!/^[a-zA-Z\s]+$/.test(namaClean)) {
      return res.status(400).json({ status: 'error', message: 'Nama lengkap hanya boleh berisi huruf dan spasi, tanpa simbol' });
    }

    // 2. Validasi Email: format dasar, tidak diawali/diakhiri simbol, dan tidak ada simbol berurutan
    const emailParts = emailClean.split('@');
    if (emailParts.length !== 2 || !emailParts[0] || !emailParts[1] || !emailParts[1].includes('.')) {
      return res.status(400).json({ status: 'error', message: 'Format email tidak valid' });
    }

    const [localPart, domainPart] = emailParts;

    // Tidak boleh diawali atau diakhiri simbol (contoh salah: .budi@gmail.com atau budi.@gmail.com)
    if (/^[^a-zA-Z0-9]|[^a-zA-Z0-9]$/.test(localPart)) {
      return res.status(400).json({ status: 'error', message: 'Email tidak boleh diawali atau diakhiri dengan simbol' });
    }

    // Simbol tidak boleh ditulis berurutan dua kali (contoh salah: budi..santoso@gmail.com)
    if (/[^a-zA-Z0-9]{2,}/.test(localPart) || /[^a-zA-Z0-9]{2,}/.test(domainPart)) {
      return res.status(400).json({ status: 'error', message: 'Simbol pada email tidak boleh ditulis berurutan dua kali' });
    }

    // 3. Validasi Password
    if (password.length < 6) {
      return res.status(400).json({ status: 'error', message: 'Password minimal 6 karakter' });
    }
    // Hapus tanda // di bawah ini jika password juga tidak boleh mengandung simbol sama sekali:
    // if (!/^[a-zA-Z0-9]+$/.test(password)) {
    //   return res.status(400).json({ status: 'error', message: 'Password hanya boleh berisi huruf dan angka, tanpa simbol' });
    // }

    const existingUser = await User.findOne({ where: { email: emailClean } });
    if (existingUser) {
      return res.status(409).json({ status: 'error', message: 'Email sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      nama: namaClean,
      email: emailClean,
      password: hashedPassword,
      role: 'user',
    });

    res.status(201).json({
      status: 'ok',
      message: 'Registrasi berhasil! Silakan login.',
      data: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Terjadi kesalahan server' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email dan password wajib diisi' });
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Email atau password salah' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ status: 'error', message: 'Email atau password salah' });
    }

    const token = jwt.sign(
      { id: user.id, nama: user.nama, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 1 hari
    });

    res.json({
      status: 'ok',
      message: 'Login berhasil',
      data: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Terjadi kesalahan server' });
  }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  res.clearCookie('token');
  res.json({ status: 'ok', message: 'Logout berhasil' });
};