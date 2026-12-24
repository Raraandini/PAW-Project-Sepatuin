// Middleware penanganan akhir: endpoint tidak ditemukan & error tak terduga

// 404 handler
function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ status: 'error', message: 'Endpoint tidak ditemukan' });
  }
  res.status(404).render('404', { title: 'Halaman tidak ditemukan' });
}

// Error handler (harus dipasang paling bawah). Menangkap error dari route supaya server tidak mati
function errorHandler(err, req, res, next) {
  console.error(err);
  if (req.originalUrl.startsWith('/api')) {
    return res.status(500).json({ status: 'error', message: 'Server error' });
  }
  res.status(500).send('Terjadi kesalahan di server');
}

module.exports = { notFoundHandler, errorHandler };
