const jwt = require('jsonwebtoken');

const getSecret = () => process.env.JWT_SECRET || 'sepatuin_super_secret_key_2026';

// Membaca user yang sedang login (opsional, tidak memblokir halaman)
exports.attachUser = (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) {
    console.log('[AUTH] Tidak ada cookie token pada request:', req.originalUrl);
    req.user = null;
    res.locals.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, getSecret());
    console.log('[AUTH] Login terbaca:', decoded.email, '| role:', decoded.role);
    req.user = decoded;
    res.locals.user = decoded;
  } catch (err) {
    console.log('[AUTH] Token gagal diverifikasi:', err.message);
    req.user = null;
    res.locals.user = null;
  }
  next();
};

// Wajib login
exports.requireAuth = (req, res, next) => {
  const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];
  if (!token) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ status: 'error', message: 'Silakan login terlebih dahulu' });
    }
    return res.redirect('/login');
  }

  try {
    req.user = jwt.verify(token, getSecret());
    next();
  } catch (err) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ status: 'error', message: 'Sesi tidak valid atau kedaluwarsa' });
    }
    return res.redirect('/login');
  }
};

// Wajib role Admin (untuk lindungi CRUD produk)
exports.requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ status: 'error', message: 'Akses ditolak. Khusus Admin.' });
  }
  next();
};