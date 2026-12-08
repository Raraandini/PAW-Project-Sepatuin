// Controller: halaman frontend (render EJS)
const Produk = require('../models/produkModel');
const formatRupiah = require('../utils/formatRupiah');

exports.beranda = async (req, res, next) => {
  try {
    const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
    // Jika ada query ?q=..., cari dari database; jika kosong, tampilkan semua produk
    const produk = q ? await Produk.search(q) : await Produk.getAll();
    res.render('homepage', {
      title: 'Sepatuin - Toko Sepatu dengan AI Chatbot',
      produk,
      formatRupiah,
      ...(q ? { q } : {}),
    });
  } catch (err) {
    next(err);
  }
};

exports.infoJurnal = (req, res) => {
  res.render('info-jurnal', {
    title: 'Info Jurnal - Sepatuin',
    anggota: [
      { nama: 'Rara Andini Batrisyia', nim: '20240140152' },
      { nama: 'Miftahul Jannah', nim: '20240140191' },
      { nama: 'Beby Ayu Verananda', nim: '20240140246' },
      { nama: 'Yusar Muhammad Fakhri', nim: '20250140127' },
      { nama: 'Ahmad Fitri Riadi Rizki', nim: '20250140130' },
      { nama: 'Muhammad Zidan Fathun Najja', nim: '20250140142' },
      { nama: 'Ally Cahhyo Virmansyah', nim: '20250140147' },
    ],
  });
};
