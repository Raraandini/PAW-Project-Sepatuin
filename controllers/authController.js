// Controller: alur request autentikasi -> panggil authService -> kirim response
const authService = require('../services/authService');
const authConfig = require('../config/auth');
const AppError = require('../utils/appError');
const { sendError, handleError } = require('../utils/httpHelper');

const UMUR_COOKIE_MS = 24 * 60 * 60 * 1000; // 1 hari, sama dengan masa berlaku token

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
    const data = await authService.register(req.body);
    res.status(201).json({ status: 'ok', message: 'Registrasi berhasil! Silakan login.', data });
  } catch (err) {
    if (err instanceof AppError) return sendError(res, err.statusCode, err.message);
    handleError(res, err, 'Terjadi kesalahan server');
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { token, user } = await authService.login(req.body);

    res.cookie(authConfig.cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: UMUR_COOKIE_MS,
    });

    res.json({ status: 'ok', message: 'Login berhasil', data: user });
  } catch (err) {
    if (err instanceof AppError) return sendError(res, err.statusCode, err.message);
    handleError(res, err, 'Terjadi kesalahan server');
  }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  res.clearCookie(authConfig.cookieName);
  res.json({ status: 'ok', message: 'Logout berhasil' });
};
